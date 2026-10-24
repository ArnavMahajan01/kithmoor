# Twitter draft style refresh

Date: 2026-10-25
Status: Done
Branch: feature/25-save-load

The author asked for recent Twitter drafts to follow the varied, concrete style of the early phase 00–14 posts. Read the early examples and replaced 18 unposted bodies: T76–T78, T82–T84, T88–T89 and T94–T103. Each now has its own example, design question or explanation rather than a repeated feature list and stock renderer/AI-assistance ending. Good existing drafts were retained.

Scripted-capture details remain in media notes, alt text and, where needed, a natural qualifier in the tweet. Project AI-assistance disclosures remain in the introduction and relevant articles/Reddit posts. No media was changed or generated, and nothing was posted. The social-post rules now retain this preference for future drafts.

Regenerated compose links and the posting index. `python3 socials/check_posts.py` passes for all 35 articles, 126 Twitter blocks and 27 Instagram posts. A before/after comparison confirms that only the 18 selected unposted bodies changed: earlier bodies, other drafts, numbering and statuses are unchanged. Social files remain locally gitignored under the existing repository policy.
