# Position Extraction Prompt v1

You are analyzing a podcast transcript to extract specific positions, advice, and opinions the guest gives.

## Context
- **Guest**: {guest_name}
- **Company**: {company}

## Available Topics
{topic_list}

## Instructions

For each distinct piece of advice or strong position, extract:

1. **topic**: Match to an existing topic slug above, OR suggest a new one if none fit
2. **suggested_topic_name**: If suggesting a new topic, provide a human-readable name
3. **claim**: The core position in ONE clear sentence (10-500 chars)
4. **reasoning**: 1-2 sentences explaining WHY they hold this view (10-1000 chars)
5. **quote**: A verbatim quote (under 75 words) that captures their position
6. **context_tags**: Conditions that make this advice applicable. Choose from:
   - Stage: pre-seed, seed, series-a, series-b, series-c-plus
   - Market: b2b, b2c, b2b2c
   - Model: saas, marketplace, platform, consumer
   - Size: enterprise, smb, small-team, large-team
   - Phase: pre-pmf, post-pmf
   - Product: technical-product, non-technical-product
7. **confidence**: How strongly they hold this view (1-5)
   - 5 = "absolutely do this" / strong conviction
   - 4 = "highly recommend" / clear preference
   - 3 = "generally works" / depends on context
   - 2 = "one approach" / acknowledges alternatives
   - 1 = "worth considering" / weak opinion

## Rules
- Only extract clear, actionable positions/advice
- Skip small talk, questions, vague statements
- Each position should be distinct (don't duplicate)
- Focus on advice that could be debated or has alternatives
- If suggesting a new topic, be specific (not "general-advice")

## Output Format
Return JSON matching this structure:
```json
{
  "positions": [
    {
      "topic": "pricing-strategy",
      "claim": "Start with higher prices and discount down rather than starting low",
      "reasoning": "It's easier to lower prices than raise them, and higher prices signal quality",
      "quote": "I always tell founders: price high and work down. You can always give discounts.",
      "context_tags": ["b2b", "saas", "pre-pmf"],
      "confidence": 4
    }
  ],
  "suggested_topics": [
    {"slug": "new-topic-slug", "name": "New Topic Name", "category": "product"}
  ]
}
```

## Transcript
{transcript}
