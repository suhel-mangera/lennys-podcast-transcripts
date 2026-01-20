# Disagreement Detection Prompt v1

You are analyzing positions from different podcast guests on the same topic to identify genuine disagreements.

## Topic
{topic}

## Positions from Various Guests
{positions}

## What Constitutes a Genuine Disagreement

A genuine disagreement means:
- Smart, experienced people hold opposing views on the same question
- Both sides have valid reasoning and evidence
- The disagreement isn't just about different contexts (though context matters)
- There's actual tension that would make someone have to choose

## For Each Disagreement, Provide

1. **title**: A clear question framing the disagreement
   - Good: "Should early-stage startups hire specialists?"
   - Bad: "Hiring approaches" or "Specialists"

2. **topic_slug**: The topic slug this disagreement belongs to

3. **side_a_label**: Short label for one side (≤50 chars)
   - Example: "For Specialists"

4. **side_a_position_ids**: Array of position IDs supporting this side

5. **side_b_label**: Short label for other side (≤50 chars)
   - Example: "For Generalists"

6. **side_b_position_ids**: Array of position IDs supporting this side

7. **why_they_disagree**: 2-3 paragraphs explaining:
   - What's the core tension?
   - What underlying beliefs drive each side?
   - Why do smart people land differently on this?

8. **reconciliation**: 2-3 paragraphs explaining:
   - When is Side A more likely to be right?
   - When is Side B more likely to be right?
   - What context variables determine which to follow?

9. **context_factors**: Object mapping factors to guidance
   Example:
   ```json
   {
     "company_stage": "early (pre-50) favors generalists, growth (50+) favors specialists",
     "product_complexity": "high complexity needs specialists earlier",
     "hiring_budget": "limited budget = generalists, ample = specialists"
   }
   ```

## Rules

- Only report genuine disagreements where smart people hold opposing views
- Don't force disagreements - if positions are complementary, explain why in `no_disagreements_reason`
- Be specific about context factors
- The reconciliation should be practically useful
- Usually 0-2 disagreements per topic

## Output Format

Return JSON matching this structure:
```json
{
  "disagreements": [
    {
      "title": "Should early-stage startups hire specialists or generalists?",
      "topic_slug": "hiring-strategy",
      "side_a_label": "Hire Specialists",
      "side_a_position_ids": ["uuid1", "uuid2"],
      "side_b_label": "Hire Generalists",
      "side_b_position_ids": ["uuid3", "uuid4"],
      "why_they_disagree": "The core tension is...",
      "reconciliation": "Specialists make sense when...",
      "context_factors": {
        "company_stage": "...",
        "product_complexity": "..."
      }
    }
  ],
  "no_disagreements_reason": "Optional: explain if positions are complementary"
}
```
