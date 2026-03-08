from sqlalchemy import (
    Column,
    String,
    Integer,
    Numeric,
    Date,
    DateTime,
    ForeignKey,
    Text,
    text
)
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from sqlalchemy.orm import relationship
from datetime import datetime

from database.db import Base


# =========================================================
# USERS
# =========================================================

class User(Base):
    __tablename__ = "users"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )

    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=True)
    password = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    oauth_provider = Column(String(50))
    # Relationships
    channels = relationship(
        "ChannelInfo",
        back_populates="owner",
        cascade="all, delete-orphan",
    )


# =========================================================
# CHANNEL INFO
# =========================================================

class ChannelInfo(Base):
    __tablename__ = "channel_info"

    channel_id = Column(String(50), primary_key=True)

    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )

    title = Column(String(255), nullable=False)
    description = Column(String)
    thumbnail_url = Column(String)

    subscriber_count = Column(Integer, default=0)
    video_count = Column(Integer, default=0)
    view_count = Column(Integer, default=0)

    last_updated = Column(
        DateTime(timezone=True),
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    # Relationships
    owner = relationship("User", back_populates="channels")
    daily_stats = relationship(
        "DailyStat",
        back_populates="channel",
        cascade="all, delete-orphan",
    )
    video_overviews = relationship(
        "VideoOverview",
        back_populates="channel",
        cascade="all, delete-orphan",
    )
    recommendations = relationship(
        "VideoRecommendation",
        back_populates="channel",
        cascade="all, delete-orphan",
    )


# =========================================================
# DAILY STATS
# =========================================================

class DailyStat(Base):
    __tablename__ = "daily_stats"

    id = Column(Integer, primary_key=True, autoincrement=True)

    channel_id = Column(
        String(50),
        ForeignKey("channel_info.channel_id", ondelete="CASCADE"),
        nullable=False,
    )

    record_date = Column(Date, nullable=False)

    views = Column(Integer, default=0)
    estimated_minutes_watched = Column(Numeric(10, 2), default=0.0)
    subscribers_gained = Column(Integer, default=0)
    subscribers_lost = Column(Integer, default=0)

    # Relationships
    channel = relationship("ChannelInfo", back_populates="daily_stats")

# =========================================================
# VIDEO OVERVIEW
# =========================================================

class VideoOverview(Base):
    __tablename__ = "video_overviews"

    id = Column(Integer, primary_key=True, autoincrement=True)

    video_id = Column(String(50), nullable=False)

    channel_id = Column(
        String(50),
        ForeignKey("channel_info.channel_id", ondelete="CASCADE"),
        nullable=False,
    )

    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)

    total_views = Column(Integer, default=0)
    average_view_duration = Column(Numeric(10, 2), default=0.0)
    total_likes = Column(Integer, default=0)
    total_dislikes = Column(Integer, default=0)
    total_comments = Column(Integer, default=0)
    total_shares = Column(Integer, default=0)

    # Relationships
    channel = relationship("ChannelInfo", back_populates="video_overviews")


# =========================================================
# VIDEO RECOMMENDATIONS
# =========================================================

class VideoRecommendation(Base):
    __tablename__ = "video_recommendations"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )

    channel_id = Column(
        String(50),
        ForeignKey("channel_info.channel_id", ondelete="CASCADE"),
        nullable=False,
    )

    title = Column(String(255), nullable=False)

    description = Column(Text, nullable=False)

    rationale = Column(Text)

    confidence_score = Column(Integer)

    status = Column(String(50), default="NEW")

    created_at = Column(
        DateTime(timezone=True),
        default=datetime.utcnow
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    # Relationship
    channel = relationship("ChannelInfo", back_populates="recommendations")