from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session
import uuid
import json
from utils.redis_client import redis_client
from ai_services.context_builder import build_ai_context
from ai_services.ai_service import generate_and_store_recommendations,generate_random_video_ideas

from database.models import (
    User as UserModel,
    ChannelInfo as ChannelInfoModel,
    DailyStat as DailyStatModel,
    VideoOverview as VideoOverviewModel,
    VideoRecommendation as VideoRecommendation
)

CACHE_TTL = 60 * 60 * 24 * 3  # 3 days

def get_daily_analytics(db: Session, channel_id: str):

    # DAILY DATA
    daily = (
        db.query(DailyStatModel)
        .filter(DailyStatModel.channel_id == channel_id)
        .order_by(DailyStatModel.record_date)
        .all()
    )

    daily_data = []
    previous_views = None

    for d in daily:

        net_subs = d.subscribers_gained - d.subscribers_lost

        avg_watch_per_view = (
            float(d.estimated_minutes_watched) / d.views
            if d.views else 0
        )

        views_growth = (
            (d.views - previous_views) / previous_views
            if previous_views else 0
        )

        daily_data.append({
            "date": d.record_date.isoformat(),
            "views": d.views,
            "watch_time": float(d.estimated_minutes_watched),
            "subs_gained": d.subscribers_gained,
            "subs_lost": d.subscribers_lost,
            "net_subs": net_subs,
            "avg_watch_per_view": round(avg_watch_per_view, 3),
            "views_growth_rate": round(views_growth, 3),
        })

        previous_views = d.views

    # WEEKLY AGGREGATION
    weekly = (
        db.query(
            func.date_trunc("week", DailyStatModel.record_date).label("week"),
            func.sum(DailyStatModel.views).label("views"),
            func.sum(DailyStatModel.estimated_minutes_watched).label("watch_time"),
            func.sum(DailyStatModel.subscribers_gained).label("subs_gained"),
            func.sum(DailyStatModel.subscribers_lost).label("subs_lost"),
        )
        .filter(DailyStatModel.channel_id == channel_id)
        .group_by("week")
        .order_by("week")
        .all()
    )

    weekly_data = [
        {
            "week": w.week.date().isoformat(),
            "views": int(w.views or 0),
            "watch_time": float(w.watch_time or 0),
            "net_subs": int((w.subs_gained or 0) - (w.subs_lost or 0)),
        }
        for w in weekly
    ]

    # MONTHLY AGGREGATION
    monthly = (
        db.query(
            func.date_trunc("month", DailyStatModel.record_date).label("month"),
            func.sum(DailyStatModel.views).label("views"),
            func.sum(DailyStatModel.estimated_minutes_watched).label("watch_time"),
            func.sum(DailyStatModel.subscribers_gained).label("subs_gained"),
            func.sum(DailyStatModel.subscribers_lost).label("subs_lost"),
        )
        .filter(DailyStatModel.channel_id == channel_id)
        .group_by("month")
        .order_by("month")
        .all()
    )

    monthly_data = [
        {
            "month": m.month.date().isoformat(),
            "views": int(m.views or 0),
            "watch_time": float(m.watch_time or 0),
            "net_subs": int((m.subs_gained or 0) - (m.subs_lost or 0)),
        }
        for m in monthly
    ]

    # TOTAL KPI SUMMARY
    totals = (
        db.query(
            func.sum(DailyStatModel.views),
            func.sum(DailyStatModel.estimated_minutes_watched),
            func.sum(DailyStatModel.subscribers_gained),
            func.sum(DailyStatModel.subscribers_lost),
        )
        .filter(DailyStatModel.channel_id == channel_id)
        .first()
    )

    total_views = int(totals[0] or 0)
    total_watch_time = float(totals[1] or 0)
    subs_gained = int(totals[2] or 0)
    subs_lost = int(totals[3] or 0)

    summary = {
        "total_views": total_views,
        "total_watch_time": total_watch_time,
        "total_subscribers_gained": subs_gained,
        "total_subscribers_lost": subs_lost,
        "net_subscribers": subs_gained - subs_lost,
        "avg_watch_per_view": (
            round(total_watch_time / total_views, 3)
            if total_views else 0
        ),
    }

    # BEST / WORST DAY
    best_day = (
        db.query(DailyStatModel)
        .filter(DailyStatModel.channel_id == channel_id)
        .order_by(DailyStatModel.views.desc())
        .first()
    )

    worst_day = (
        db.query(DailyStatModel)
        .filter(DailyStatModel.channel_id == channel_id)
        .order_by(DailyStatModel.views.asc())
        .first()
    )

    highlights = {
        "best_day_views": {
            "date": best_day.record_date.isoformat() if best_day else None,
            "views": best_day.views if best_day else 0,
        },
        "worst_day_views": {
            "date": worst_day.record_date.isoformat() if worst_day else None,
            "views": worst_day.views if worst_day else 0,
        },
    }

    return {
        "summary": summary,
        "highlights": highlights,
        "daily": daily_data,
        "weekly": weekly_data,
        "monthly": monthly_data,
    }

def fetch_channel_recommendations(db: Session, channel_id: str):
    recommendations = (
        db.query(VideoRecommendation)
        .filter(VideoRecommendation.channel_id == channel_id)
        .order_by(VideoRecommendation.created_at.desc())
        .all()
    )

    if not recommendations:
        return {
            "channel_id": channel_id,
            "recommendations": []
        }

    return {
        "channel_id": channel_id,
        "recommendations": [
            {
                "id": str(rec.id),
                "title": rec.title,
                "description": rec.description,
                "rationale": rec.rationale,
                "confidence_score": rec.confidence_score,
                "video_type": rec.video_type,
                "status": rec.status,
                "created_at": rec.created_at.isoformat(),
                "updated_at": rec.updated_at.isoformat() if rec.updated_at else None
            }
            for rec in recommendations
        ]
    }

def update_recommendation_status_service(
    db: Session,
    recommendation_id: str,
    status: str
):
    recommendation = (
        db.query(VideoRecommendation)
        .filter(VideoRecommendation.id == recommendation_id)
        .first()
    )

    if not recommendation:
        raise HTTPException(status_code=404, detail="Recommendation not found")

    if status not in ["NEW", "ACCEPTED", "REJECTED"]:
        raise HTTPException(status_code=400, detail="Invalid status")

    recommendation.status = status

    db.commit()
    db.refresh(recommendation)

    return {
        "message": "Status updated",
        "recommendation_id": recommendation_id,
        "status": recommendation.status
    }

def generate_channel_ideas_service(db: Session, channel_id: str):
    cache_key = f"recommendations:{channel_id}"

    cached = redis_client.get(cache_key)

    if cached:
        return {
            "source": "cache",
            "recommendations": json.loads(cached)
        }

    context = build_ai_context(channel_id)

    recommendations = generate_and_store_recommendations(
        db=db,
        channel_id=channel_id,
        context=context
    )

    redis_client.setex(
        cache_key,
        CACHE_TTL,
        json.dumps([rec.__dict__ for rec in recommendations])
    )

    return {
        "source": "ai",
        "recommendations": recommendations
    }

def get_channel_data_service(db: Session, channel_id: str):
    channel = (
        db.query(ChannelInfoModel)
        .filter(ChannelInfoModel.channel_id == channel_id)
        .first()
    )

    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")

    daily_stats = (
        db.query(DailyStatModel)
        .filter(DailyStatModel.channel_id == channel_id)
        .order_by(DailyStatModel.record_date)
        .all()
    )

    video_overviews = (
        db.query(VideoOverviewModel)
        .filter(VideoOverviewModel.channel_id == channel_id)
        .order_by(VideoOverviewModel.total_views.desc())
        .all()
    )

    return {
        "channel": {
            "channel_id": channel.channel_id,
            "title": channel.title,
            "description": channel.description,
            "thumbnail_url": channel.thumbnail_url,
            "subscriber_count": channel.subscriber_count,
            "video_count": channel.video_count,
            "view_count": channel.view_count,
            "last_updated": channel.last_updated.isoformat() if channel.last_updated else None,
        },
        "daily_stats": [
            {
                "date": stat.record_date.isoformat(),
                "views": stat.views,
                "watch_time": float(stat.estimated_minutes_watched),
                "subs_gained": stat.subscribers_gained,
                "subs_lost": stat.subscribers_lost,
                "net_subs": stat.subscribers_gained - stat.subscribers_lost,
            }
            for stat in daily_stats
        ],
        "video_overviews": [
            {
                "video_id": vo.video_id,
                "start_date": vo.start_date.isoformat(),
                "end_date": vo.end_date.isoformat(),
                "total_views": vo.total_views,
                "avg_view_duration": float(vo.average_view_duration),
                "total_likes": vo.total_likes,
                "total_dislikes": vo.total_dislikes,
                "total_comments": vo.total_comments,
                "total_shares": vo.total_shares,
            }
            for vo in video_overviews
        ],
    }

def get_current_user_service(db: Session, payload: dict):
    user_id = payload.get("user_id")

    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    user = db.query(UserModel).filter(UserModel.id == uuid.UUID(user_id)).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    channels = (
        db.query(ChannelInfoModel)
        .filter(ChannelInfoModel.user_id == user.id)
        .all()
    )

    return {
        "user": {
            "id": str(user.id),
            "name": user.name,
            "email": user.email,
            "oauth_provider": user.oauth_provider,
            "created_at": user.created_at.isoformat() if user.created_at else None,
        },
        "channels": [
            {
                "channel_id": ch.channel_id,
                "title": ch.title,
                "description": ch.description,
                "thumbnail_url": ch.thumbnail_url,
                "subscriber_count": ch.subscriber_count,
                "video_count": ch.video_count,
                "view_count": ch.view_count,
                "last_updated": ch.last_updated.isoformat() if ch.last_updated else None,
            }
            for ch in channels
        ],
    }

def generate_random_channel_ideas_service(db: Session, channel_id: str):

    cache_key = f"random ideas:{channel_id}"

    # 1. Check cache
    cached = redis_client.get(cache_key)

    if cached:
        return {
            "source": "cache",
            "recommendations": json.loads(cached)
        }

    # 3. Generate ideas + store in DB
    recommendations = generate_random_video_ideas(
        db=db,
        channel_id=channel_id,
    )

    # 4. Convert SQLAlchemy objects → JSON-safe dict
    ideas = [
        {
            "id": str(rec.id),
            "title": rec.title,
            "description": rec.description,
            "rationale": rec.rationale,
            "confidence_score": rec.confidence_score,
            "status": rec.status
        }
        for rec in recommendations
    ]

 
    redis_client.setex(
        cache_key,
        CACHE_TTL,
        json.dumps(ideas)
    )


    return {
        "source": "ai",
        "recommendations": ideas
    }