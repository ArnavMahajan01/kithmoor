"""Adds or refreshes the "Open" column in the status tables of the Twitter and Reddit post files.

    python3 socials/post_links.py

For every post (T02, R02, ...) the column holds two links:
- "text" jumps to the post's section in the same file, where the text to copy is.
- "compose" opens the site's own new-post page with the text already filled in. On Twitter it fills in the first post
  of the post (the first post of a thread). On Reddit it opens the submit page of the first suggested subreddit with the
  title filled in. Pictures and videos cannot be filled in, so attach them yourself. Whether the pages fill in the text
  depends on the site, and you need to be logged in.

Run it after adding a post, so the new row gets its links. It only changes the Open column.
"""

import os
import re
import sys
from urllib.parse import quote

ROOT = os.path.dirname(os.path.abspath(__file__))


def slug(heading):
    """The anchor GitHub and VS Code give a heading: lower case, punctuation dropped, spaces to hyphens."""
    return re.sub(r"[^\w\- ]", "", heading.lower()).replace(" ", "-")


def sections(text, prefix):
    """post id -> (heading, body of its section), for headings like `## T02: Topic`."""
    out = {}
    parts = re.split(r"^(## " + prefix + r"\d+: .*)$", text, flags=re.M)
    for i in range(1, len(parts), 2):
        heading = parts[i][3:]
        out[heading.split(":")[0]] = (heading, parts[i + 1])
    return out


def first_block(body, after=None):
    start = body.index(after) if after else 0
    m = re.search(r"```text\n(.*?)\n```", body[start:], re.S)
    return m.group(1) if m else ""


def open_cell(post_id, heading, body, prefix):
    anchor = f"[text](#{slug(heading)})"
    if prefix == "T":
        url = "https://twitter.com/intent/tweet?text=" + quote(first_block(body), safe="")
    else:
        sub = re.search(r"Where: r/(\w+)", body)
        title = first_block(body, "Title:")
        url = f"https://www.reddit.com/r/{sub.group(1) if sub else 'gamedev'}/submit?type=TEXT&title=" + quote(title, safe="")
    return f"{anchor} · [compose]({url})"


def refresh(path, prefix):
    text = open(path, encoding="utf-8").read()
    secs = sections(text, prefix)
    lines = text.split("\n")
    out = []
    for line in lines:
        if line.startswith("| # |"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if "Open" not in cells:
                cells.insert(len(cells) - 1, "Open")
            out.append("| " + " | ".join(cells) + " |")
        elif re.match(r"^\|-+\|", line):
            n = len(re.findall(r"\|", line)) - 1
            want = len(re.search(r"^\| # \|.*$", "\n".join(out[-1:]), re.M).group(0).strip().strip("|").split("|")) if out and out[-1].startswith("| # |") else n
            out.append("|" + "|".join(["---"] * want) + "|")
        elif re.match(r"^\| " + prefix + r"\d+ \|", line):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            post_id = cells[0]
            if post_id in secs:
                heading, body = secs[post_id]
                cell = open_cell(post_id, heading, body, prefix)
            else:
                cell = "-"
            if len(cells) == 6:
                cells[4] = cell
            else:
                cells.insert(len(cells) - 1, cell)
            out.append("| " + " | ".join(cells) + " |")
        else:
            out.append(line)
    open(path, "w", encoding="utf-8").write("\n".join(out))
    return len(secs)


if __name__ == "__main__":
    for rel, prefix in (("twitter/posts.md", "T"), ("reddit/posts.md", "R")):
        n = refresh(os.path.join(ROOT, rel), prefix)
        print(f"{rel}: links for {n} posts")
    sys.exit(0)
