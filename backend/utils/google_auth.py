import os
import uuid
import logging
import asyncio
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from functools import partial

from fastapi import APIRouter
from fastapi.responses import RedirectResponse
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from dotenv import load_dotenv
from sqlalchemy.orm import Session
from sqlalchemy.dialects.postgresql import insert as pg_insert

from database.db import SessionLocal
from database.models import User, ChannelInfo, DailyStat, VideoOverview
from utils.jwt_handler import create_access_token

load_dotenv()

router = APIRouter()
logger = logging.getLogger(__name__)

CLIENT_ID = os.getenv("CLIENT_ID")
CLIENT_SECRET = os.getenv("CLIENT_SECRET")
REDIRECT_URI = os.getenv("REDIRECT_URI")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

# Store flow globally (for single-server usage)
flow_instance = None

# Reusable thread pool for blocking I/O
_executor = ThreadPoolExecutor(max_workers=10)

SCOPES = [
    "https://www.googleapis.com/auth/yt-analytics.readonly",
    "https://www.googleapis.com/auth/yt-analytics-monetary.readonly",
    "https://www.googleapis.com/auth/youtube.readonly",
]


def get_flow():
    return Flow.from_client_config(
        {
            "web": {
                "client_id": CLIENT_ID,
                "client_secret": CLIENT_SECRET,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
            }
        },
        scopes=SCOPES,
        redirect_uri=REDIRECT_URI,
    )


# ─────────────────────────────────────
# Helper: run blocking call in thread pool
# ─────────────────────────────────────

async def _run_in_executor(func, *args, **kwargs):
    """Run a blocking function in the thread pool executor."""
    loop = asyncio.get_event_loop()
    if kwargs:
        func = partial(func, **kwargs)
    return await loop.run_in_executor(_executor, func, *args)


# ─────────────────────────────────────
# Helper: fetch analytics for a single video
# ─────────────────────────────────────

def _fetch_single_video_analytics(youtube_analytics, channel_id, vid_id, start_date, end_date):
    """Blocking call to fetch analytics for one video. Meant to run in a thread."""
    try:
        vid_analytics = youtube_analytics.reports().query(
            ids=f"channel=={channel_id}",
            startDate=start_date.isoformat(),
            endDate=end_date.isoformat(),
            metrics="views,averageViewDuration,likes,dislikes,comments,shares",
            filters=f"video=={vid_id}",
        ).execute()
        rows = vid_analytics.get("rows", [])
        if rows:
            return (vid_id, rows[0])
    except Exception as e:
        logger.warning(f"Could not fetch analytics for video {vid_id}: {e}")
    return None


# ─────────────────────────────────────
# 1️⃣  Redirect user to Google OAuth
# ─────────────────────────────────────

@router.get("/auth/youtube")
def youtube_login():
    global flow_instance
    flow_instance = get_flow()
    auth_url, _ = flow_instance.authorization_url(
        access_type="offline",
        prompt="consent",
    )
    return RedirectResponse(auth_url)


# ─────────────────────────────────────
# 2️⃣  OAuth callback – optimised
# ─────────────────────────────────────

@router.get("/oauth2callback")
async def oauth_callback(code: str):
    global flow_instance
    flow = flow_instance

    # Exchange the authorization code for credentials
    await _run_in_executor(flow.fetch_token, code=code)
    credentials = flow.credentials

    # ── Build both API clients in parallel ──
    yt_future, yta_future = (
        _run_in_executor(build, "youtube", "v3", credentials=credentials),
        _run_in_executor(build, "youtubeAnalytics", "v2", credentials=credentials),
    )
    youtube, youtube_analytics = await asyncio.gather(yt_future, yta_future)

    # ───────────── FETCH CHANNEL INFO + DAILY ANALYTICS in parallel ─────────────
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=90)

    async def _fetch_channel():
        return await _run_in_executor(
            youtube.channels().list(part="snippet,statistics", mine=True).execute
        )

    async def _fetch_daily_analytics(ch_id):
        try:
            return await _run_in_executor(
                youtube_analytics.reports().query(
                    ids=f"channel=={ch_id}",
                    startDate=start_date.isoformat(),
                    endDate=end_date.isoformat(),
                    metrics="views,estimatedMinutesWatched,subscribersGained,subscribersLost",
                    dimensions="day",
                    sort="day",
                ).execute
            )
        except Exception as e:
            logger.warning(f"Could not fetch daily analytics: {e}")
            return {"rows": []}

    # We need channel_id before daily analytics, so fetch channel first
    channel_response = await _fetch_channel()

    channel_item = channel_response["items"][0]
    channel_id = channel_item["id"]
    snippet = channel_item["snippet"]
    statistics = channel_item["statistics"]

    channel_name = snippet["title"]
    channel_description = snippet.get("description", "")
    channel_thumbnail = snippet.get("thumbnails", {}).get("high", {}).get("url", "")

    subscriber_count = int(statistics.get("subscriberCount", 0))
    video_count = int(statistics.get("videoCount", 0))
    view_count = int(statistics.get("viewCount", 0))

    email = f"{channel_id}@youtube"

    # ── Now fire daily analytics + video list fetch in parallel ──
    async def _fetch_video_ids():
        try:
            search_response = await _run_in_executor(
                youtube.search().list(
                    part="id",
                    channelId=channel_id,
                    type="video",
                    order="date",
                    maxResults=50,
                ).execute
            )
            return [
                item["id"]["videoId"]
                for item in search_response.get("items", [])
                if item["id"].get("videoId")
            ]
        except Exception as e:
            logger.warning(f"Could not fetch video list: {e}")
            return []

    daily_task = _fetch_daily_analytics(channel_id)
    video_ids_task = _fetch_video_ids()

    daily_response, video_ids = await asyncio.gather(daily_task, video_ids_task)
    daily_rows = daily_response.get("rows", [])

    # ── Fetch video statistics (single batched call) ──
    video_items = []
    if video_ids:
        try:
            videos_response = await _run_in_executor(
                youtube.videos().list(
                    part="statistics",
                    id=",".join(video_ids),
                ).execute
            )
            video_items = videos_response.get("items", [])
        except Exception as e:
            logger.warning(f"Could not fetch video data: {e}")

    # ───────────── FETCH PER-VIDEO ANALYTICS (parallel) ─────────────
    video_analytics_map = {}
    if video_items:
        tasks = [
            _run_in_executor(
                _fetch_single_video_analytics,
                youtube_analytics, channel_id, vid["id"], start_date, end_date,
            )
            for vid in video_items
        ]
        results = await asyncio.gather(*tasks)
        for result in results:
            if result:
                video_analytics_map[result[0]] = result[1]

    # ═══════════════════════════════════════════
    #  PERSIST EVERYTHING TO POSTGRES (batched)
    # ═══════════════════════════════════════════

    db: Session = SessionLocal()

    try:
        # ── 1. User (upsert) ──
        user = db.query(User).filter(User.email == email).first()
        if not user:
            user = User(
                id=uuid.uuid4(),
                name=channel_name,
                email=email,
                oauth_provider="youtube",
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        user_id = user.id

        # ── 2. Channel Info (upsert using ON CONFLICT) ──
        channel_stmt = pg_insert(ChannelInfo).values(
            channel_id=channel_id,
            user_id=user_id,
            title=channel_name,
            description=channel_description,
            thumbnail_url=channel_thumbnail,
            subscriber_count=subscriber_count,
            video_count=video_count,
            view_count=view_count,
            last_updated=datetime.utcnow(),
        ).on_conflict_do_update(
            index_elements=["channel_id"],
            set_={
                "title": channel_name,
                "description": channel_description,
                "thumbnail_url": channel_thumbnail,
                "subscriber_count": subscriber_count,
                "video_count": video_count,
                "view_count": view_count,
                "last_updated": datetime.utcnow(),
            },
        )
        db.execute(channel_stmt)
        db.commit()

        # ── 3. Daily Stats (bulk upsert) ──
        if daily_rows:
            daily_values = []
            for row in daily_rows:
                record_date = datetime.strptime(row[0], "%Y-%m-%d").date()
                daily_values.append({
                    "channel_id": channel_id,
                    "record_date": record_date,
                    "views": int(row[1]),
                    "estimated_minutes_watched": float(row[2]),
                    "subscribers_gained": int(row[3]),
                    "subscribers_lost": int(row[4]),
                })

            # Use PostgreSQL upsert: ON CONFLICT (channel_id, record_date)
            # DailyStat uses auto-increment id, so we need a unique constraint.
            # Fallback: delete existing rows for the date range and bulk insert.
            existing_dates = [v["record_date"] for v in daily_values]
            db.query(DailyStat).filter(
                DailyStat.channel_id == channel_id,
                DailyStat.record_date.in_(existing_dates),
            ).delete(synchronize_session=False)

            db.bulk_insert_mappings(DailyStat, daily_values)
            db.commit()

        # ── 4. Video Overviews (bulk upsert) ──
        if video_items:
            overview_values = []
            vid_ids_to_upsert = []

            for vid in video_items:
                vid_id = vid["id"]
                vid_ids_to_upsert.append(vid_id)
                stats = vid.get("statistics", {})
                analytics_row = video_analytics_map.get(vid_id)

                total_views = int(stats.get("viewCount", 0))
                total_likes = int(stats.get("likeCount", 0))
                total_comments = int(stats.get("commentCount", 0))

                avg_view_duration = 0.0
                total_dislikes = 0
                total_shares = 0

                if analytics_row:
                    avg_view_duration = float(analytics_row[1])
                    total_dislikes = int(analytics_row[3])
                    total_shares = int(analytics_row[5])

                overview_values.append({
                    "video_id": vid_id,
                    "channel_id": channel_id,
                    "start_date": start_date,
                    "end_date": end_date,
                    "total_views": total_views,
                    "average_view_duration": avg_view_duration,
                    "total_likes": total_likes,
                    "total_dislikes": total_dislikes,
                    "total_comments": total_comments,
                    "total_shares": total_shares,
                })

            # Delete existing rows for this channel + date range + these video ids
            db.query(VideoOverview).filter(
                VideoOverview.channel_id == channel_id,
                VideoOverview.start_date == start_date,
                VideoOverview.end_date == end_date,
                VideoOverview.video_id.in_(vid_ids_to_upsert),
            ).delete(synchronize_session=False)

            db.bulk_insert_mappings(VideoOverview, overview_values)
            db.commit()

    except Exception as e:
        db.rollback()
        logger.error(f"Database error during OAuth data persistence: {e}", exc_info=True)
        raise
    finally:
        db.close()

    # ───────────── CREATE JWT & REDIRECT ─────────────
    token = create_access_token({
        "user_id": str(user_id),
        "channel_id": channel_id,
    })

    return RedirectResponse(
        f"{FRONTEND_URL}/?token={token}&channel_id={channel_id}"
    )