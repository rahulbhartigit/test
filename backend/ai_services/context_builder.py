from sqlalchemy.orm import Session
from sqlalchemy import desc
from database.db import SessionLocal
from database.models import ChannelInfo, VideoOverview


def build_ai_context(channel_id: str) -> dict:
    """
    Builds an AI-ready context for a given channel.

    The context includes:
    - Channel metadata
    - Top 7 videos ranked by a performance score
    """

    db: Session = SessionLocal()

    try:

        # Fetch channel information
        channel = (
            db.query(ChannelInfo)
            .filter(ChannelInfo.channel_id == channel_id)
            .first()
        )

        if not channel:
            return {"error": "Channel not found"}

        # Weighted performance score
        score = (
            0.6 * VideoOverview.total_views +
            0.2 * VideoOverview.total_likes +
            0.1 * VideoOverview.total_comments +
            0.1 * VideoOverview.total_shares
        )

        # Fetch top 7 performing videos
        videos = (
            db.query(VideoOverview)
            .filter(VideoOverview.channel_id == channel_id)
            .order_by(desc(score))
            .limit(7)
            .all()
        )

        top_videos = []

        for v in videos:

            # Calculate engagement metrics
            engagement = (
                v.total_likes +
                v.total_comments +
                v.total_shares
            )

            engagement_rate = (
                engagement / v.total_views
                if v.total_views > 0 else 0
            )

            like_ratio = (
                v.total_likes /
                (v.total_likes + v.total_dislikes)
                if (v.total_likes + v.total_dislikes) > 0 else 0
            )

            top_videos.append({
                "video_id": v.video_id,
                "views": v.total_views,
                "avg_view_duration": float(v.average_view_duration),
                "likes": v.total_likes,
                "comments": v.total_comments,
                "shares": v.total_shares,
                "engagement_rate": round(engagement_rate, 4),
                "like_ratio": round(like_ratio, 4),
                "period": {
                    "start": str(v.start_date),
                    "end": str(v.end_date)
                }
            })

        context = {
            "channel": {
                "channel_id": channel.channel_id,
                "title": channel.title,
                "subscriber_count": channel.subscriber_count,
                "video_count": channel.video_count,
                "total_views": channel.view_count,
                "description": channel.description,
                "thumbnail_url": channel.thumbnail_url
            },
            "top_videos": top_videos
        }

        return context

    finally:
        db.close()