import React from "react";
import ReactMarkdown, { Components } from "react-markdown";

export const markdownComponents: Components = {
  p: ({ node: _node, ...props }) => { void _node; return <p className="mb-4 text-zinc-650 dark:text-zinc-400" {...props} />; },
  ul: ({ node: _node, ...props }) => { void _node; return <ul className="list-disc pl-5 mb-4 space-y-2 text-zinc-650 dark:text-zinc-400" {...props} />; },
  ol: ({ node: _node, ...props }) => { void _node; return <ol className="list-decimal pl-5 mb-4 space-y-2 text-zinc-650 dark:text-zinc-400" {...props} />; },
  li: ({ node: _node, ...props }) => { void _node; return <li className="text-zinc-650 dark:text-zinc-400" {...props} />; },
  h1: ({ node: _node, ...props }) => { void _node; return <h1 className="text-xl font-bold text-zinc-900 dark:text-white mt-6 mb-2 border-b border-zinc-200 dark:border-zinc-900 pb-1" {...props} />; },
  h2: ({ node: _node, ...props }) => { void _node; return <h2 className="text-lg font-bold text-zinc-900 dark:text-white mt-4 mb-2" {...props} />; },
  h3: ({ node: _node, ...props }) => { void _node; return <h3 className="text-md font-semibold text-zinc-900 dark:text-white mt-3 mb-2" {...props} />; },
  strong: ({ node: _node, ...props }) => { void _node; return <strong className="font-bold text-zinc-800 dark:text-zinc-200" {...props} />; },
  em: ({ node: _node, ...props }) => { void _node; return <em className="italic text-zinc-550 dark:text-zinc-400" {...props} />; },
};

interface CustomMarkdownProps {
  children: string;
}

export default function CustomMarkdown({ children }: CustomMarkdownProps) {
  return (
    <ReactMarkdown components={markdownComponents}>
      {children}
    </ReactMarkdown>
  );
}
