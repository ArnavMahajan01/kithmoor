"""Checks the social posts. Run it from the repository root after adding or editing posts:

    python3 socials/check_posts.py

It checks that every Twitter post fits in 280 characters (a [Medium link] counts as 23), every Reddit title fits in
300, no post has an em dash, an en dash, a semicolon or bold text, every media file named in the posts exists, the
numbers run without gaps, each post has a row in its status table, and the `Open` links in that table point at real posts.
"""

import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from post_links import slug  # noqa: E402

ROOT = os.path.dirname(os.path.abspath(__file__))
problems = []


def blocks(text):
    """Every ```text block in the file, in order."""
    return re.findall(r"```text\n(.*?)\n```", text, re.S)


def check_file(path, prefix, limit_for):
    text = open(path, encoding="utf-8").read()
    rows = re.findall(r"^\| ([TR]\d+) \|", text, re.M)
    heads = re.findall(r"^## ([TR]\d+):", text, re.M)
    numbers = sorted(int(h[1:]) for h in heads)
    expected = list(range(numbers[0], numbers[0] + len(numbers))) if numbers else []
    if numbers != expected:
        problems.append(f"{path}: post numbers have a gap: {numbers}")
    for h in heads:
        if h not in rows:
            problems.append(f"{path}: {h} has no row in the status table")
    for r in rows:
        if r not in heads and r != f"{prefix}01":
            problems.append(f"{path}: the status table has {r} but there is no post {r}")
    anchors = {slug(h) for h in re.findall(r"^## (.*)$", text, re.M)}
    for line in text.split("\n"):
        m = re.match(r"^\| ([TR]\d+) \|", line)
        if not m or m.group(1) == f"{prefix}01":
            continue
        link = re.search(r"\[text\]\(#([^)]+)\)", line)
        if not link:
            problems.append(f"{path}: {m.group(1)} has no text link (run socials/post_links.py)")
        elif link.group(1) not in anchors:
            problems.append(f"{path}: {m.group(1)} links to #{link.group(1)} but no heading has that anchor (run socials/post_links.py)")
        if "[compose](" not in line:
            problems.append(f"{path}: {m.group(1)} has no compose link (run socials/post_links.py)")
    for media in set(re.findall(r"`((?:videos|images|medium-articles)/[^`]+)`", text)):
        if not os.path.exists(os.path.join(ROOT, media)):
            problems.append(f"{path}: missing media file {media}")
    for i, block in enumerate(blocks(text), 1):
        for bad in ("—", "–", ";", "**"):
            if bad in block:
                problems.append(f"{path}: block {i} has {bad!r}")
    return text


def main():
    twitter = check_file(os.path.join(ROOT, "twitter", "posts.md"), "T", None)
    longest = 0
    for i, block in enumerate(blocks(twitter), 1):
        n = len(block.replace("[Medium link]", "x" * 23))
        longest = max(longest, n)
        if n > 280:
            problems.append(f"twitter: block {i} is {n} characters ({block[:40]!r}...)")
    reddit = check_file(os.path.join(ROOT, "reddit", "posts.md"), "R", None)
    for m in re.finditer(r"Title:\n\n```text\n(.*?)\n```", reddit, re.S):
        if len(m.group(1)) > 300:
            problems.append(f"reddit: a title is {len(m.group(1))} characters ({m.group(1)[:40]!r}...)")
    print(f"twitter blocks: {len(blocks(twitter))}, longest {longest} characters")
    reddit_posts = len(re.findall(r"^## R\d+:", reddit, re.M))
    print(f"reddit posts: {reddit_posts}")
    if problems:
        print("\nProblems:")
        for p in problems:
            print(" -", p)
        sys.exit(1)
    print("All good.")


if __name__ == "__main__":
    main()
