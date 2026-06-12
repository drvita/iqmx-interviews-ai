import React from "react";
import ReactMarkdown, { Components } from "react-markdown";

export const markdownComponents: Components = {
  p: ({ node, ...props }) => <p className="mb-4 text-zinc-650 dark:text-zinc-400" {...props} />,
  ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-4 space-y-2 text-zinc-650 dark:text-zinc-400" {...props} />,
  ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-4 space-y-2 text-zinc-650 dark:text-zinc-400" {...props} />,
  li: ({ node, ...props }) => <li className="text-zinc-650 dark:text-zinc-400" {...props} />,
  h1: ({ node, ...props }) => <h1 className="text-xl font-bold text-zinc-900 dark:text-white mt-6 mb-2 border-b border-zinc-200 dark:border-zinc-900 pb-1" {...props} />,
  h2: ({ node, ...props }) => <h2 className="text-lg font-bold text-zinc-900 dark:text-white mt-4 mb-2" {...props} />,
  h3: ({ node, ...props }) => <h3 className="text-md font-semibold text-zinc-900 dark:text-white mt-3 mb-2" {...props} />,
  strong: ({ node, ...props }) => <strong className="font-bold text-zinc-800 dark:text-zinc-200" {...props} />,
  em: ({ node, ...props }) => <em className="italic text-zinc-550 dark:text-zinc-400" {...props} />,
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
