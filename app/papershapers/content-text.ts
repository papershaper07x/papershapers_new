// Convert prose-only TeX emphasis, including JSON's accidental tab escape.
// Code and actual mathematics retain their exact content.
export function readablePracticeText(text: string): string {
  return text.split(/(```[\s\S]*?```|`[^`\n]*`|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g).map((part, index) => {
    if (index % 2) return part;
    return part
      .replace(/(?:\\textbf|\textbf)\{([^{}]*)\}/g, "**$1**")
      .replace(/(?:\\textit|\textit|\\emph)\{([^{}]*)\}/g, "*$1*");
  }).join("");
}
