// Remove the time marker without leaving its line break above the actual post.
function trimLeading(container) {
  while (container.firstChild) {
    const node = container.firstChild;
    if (node.nodeType === 3 && !node.textContent.trim()) { node.remove(); continue; }
    if (node.nodeType === 1 && node.tagName === 'BR') { node.remove(); continue; }
    if (node.nodeType === 1 && node.tagName === 'P') {
      trimLeading(node);
      if (!node.childNodes.length) { node.remove(); continue; }
    }
    break;
  }
}

export function extractMicroContent(li) {
  const clone = li.cloneNode(true);
  trimLeading(clone);
  const first = clone.firstElementChild?.tagName === 'P' ? clone.firstElementChild : clone;
  const match = first.textContent.match(/^\s*(\d{1,2}:\d{2})(?:\s+|$)/);
  const time = match ? match[1].padStart(5, '0') : '';
  if (match) {
    let remaining = match[0].length;
    const walker = document.createTreeWalker(first, NodeFilter.SHOW_TEXT);
    let node;
    while (remaining && (node = walker.nextNode())) {
      const consumed = Math.min(remaining, node.textContent.length);
      node.textContent = node.textContent.slice(consumed);
      remaining -= consumed;
    }
  }
  trimLeading(clone);
  return { time, html: clone.innerHTML };
}
