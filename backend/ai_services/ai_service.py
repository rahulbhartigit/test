import boto3
import json
from sqlalchemy.orm import Session
from database.models import VideoRecommendation


# Initialize Bedrock runtime client
bedrock_client = boto3.client(
    service_name="bedrock-runtime",
    region_name="us-east-1"
)

def generate_video_ideas(context: dict) -> list:
    """
    Generate YouTube video ideas using Claude Sonnet 4.6
    based on channel analytics context.
    """

    channel = context["channel"]
    videos = context["top_videos"]

    videos_text = "\n".join([
        (
            f"- Video ID: {v['video_id']} | "
            f"Views: {v['views']} | "
            f"Avg View Duration: {v['avg_view_duration']}s | "
            f"Likes: {v['likes']} | "
            f"Comments: {v['comments']} | "
            f"Shares: {v['shares']} | "
            f"Engagement Rate: {v['engagement_rate']} | "
            f"Like Ratio: {v['like_ratio']}"
        )
        for v in videos
    ])

    prompt = f"""
You are an expert YouTube growth strategist who specializes in identifying viral content patterns and predicting high-performing video topics.

Analyze the channel data below and identify patterns from the top-performing videos, such as:
- topic themes
- curiosity-driven hooks
- emotional triggers
- educational or entertainment value
- content formats that attract views

CHANNEL INFORMATION
Name: {channel['title']}
Subscribers: {channel['subscriber_count']}
Total Videos: {channel['video_count']}
Total Channel Views: {channel['view_count']}

TOP PERFORMING VIDEOS
{videos_text}

TASK

1. Identify patterns in the successful videos.
2. Generate 3 new YouTube video ideas that follow similar successful patterns but feel fresh and unique.
3. Optimize each idea for high click-through rate and strong viewer curiosity.

Each idea should:
- include a compelling title that attracts clicks
- describe a clear video concept
- explain why the idea could perform well based on the patterns observed

Respond ONLY with a valid JSON array.

Each object must contain exactly these fields:
- title
- description
- rationale
- confidence_score (integer 0–100)

Rules:
- Do not include any text outside the JSON response
- Do not include markdown formatting
- Ensure the output is valid JSON
"""

    try:

        response = bedrock_client.converse(
            modelId="deepseek.v3.2",
            messages=[
                {
                    "role": "user",
                    "content": [{"text": prompt}]
                }
            ],
            inferenceConfig={
                "maxTokens": 1000,
                "temperature": 0.7
            }
        )

        raw_text = response["output"]["message"]["content"][0]["text"].strip()

        if raw_text.startswith("```json"):
            raw_text = raw_text[7:]
        elif raw_text.startswith("```"):
            raw_text = raw_text[3:]
            
        if raw_text.endswith("```"):
            raw_text = raw_text[:-3]

        ideas = json.loads(raw_text)

        return ideas

    except Exception as e:
        print(f"AI generation error: {e}")
        return []


def store_recommendations(db: Session, channel_id: str, ideas: list):
    """
    Store AI generated recommendations in the database.
    Each idea becomes one row.
    """

    stored = []

    for idea in ideas:

        recommendation = VideoRecommendation(
            channel_id=channel_id,
            title=idea["title"],
            description=idea["description"],
            rationale=idea.get("rationale"),
            confidence_score=idea.get("confidence_score"),
            video_type="LONG_FORM",
            status="NEW"
        )

        db.add(recommendation)
        stored.append(recommendation)

    db.commit()

    for rec in stored:
        db.refresh(rec)

    return stored


def generate_and_store_recommendations(
    db: Session,
    channel_id: str,
    context: dict
):
    """
    Full pipeline:
    1. Generate AI ideas
    2. Store them in database
    """

    ideas = generate_video_ideas(context)

    if not ideas:
        return []

    recommendations = store_recommendations(
        db=db,
        channel_id=channel_id,
        ideas=ideas
    )

    return recommendations


def generate_random_video_ideas(db: Session,
    channel_id: str):

    prompt = """
You are an expert YouTube growth strategist who studies viral content patterns.

Generate 3 highly engaging YouTube video ideas that have strong potential to go viral.

Each idea should:
- have a strong curiosity-driven hook
- be easy to understand for a broad audience
- feel fresh and unique
- focus on topics that naturally trigger clicks and shares
- avoid generic or overused ideas

Make the titles compelling and optimized for high click-through rate.

Respond ONLY with a valid JSON array.

Each object must contain:
{
"title": "...",
"description": "...",
"rationale": "..."
"confidence_score": integer between 0 and 100
}

Rules:
- Do not include explanations outside the JSON
- Do not include markdown formatting
- Ensure the response is valid JSON
"""

    response = bedrock_client.converse(
        modelId="deepseek.v3.2",
        messages=[
            {
                "role": "user",
                "content": [{"text": prompt}]
            }
        ],
        inferenceConfig={
            "maxTokens": 500,
            "temperature": 0.9
        }
    )

    raw_text = response["output"]["message"]["content"][0]["text"]

    ideas= json.loads(raw_text)

    recommendations = store_recommendations(
        db=db,
        channel_id=channel_id,
        ideas=ideas
    )

    return recommendations
    
    