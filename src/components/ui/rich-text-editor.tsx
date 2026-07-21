"use client";

import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const modules = {
  toolbar: [
    [{ header: [1, 2, 3, 4, 5, 6, false] }],
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    [{ indent: "-1" }, { indent: "+1" }],
    ["blockquote", "code-block"],
    ["link", "image"],
    [{ color: [] }, { background: [] }],
    [{ align: [] }],
    ["clean"],
  ],
};

const formats = [
  "header", "bold", "italic", "underline", "strike",
  "list", "bullet", "indent",
  "blockquote", "code-block",
  "link", "image",
  "color", "background",
  "align",
];

export function RichTextEditor({ value, onChange, placeholder }: RichTextEditorProps) {
  return (
    <div className="rich-text-editor">
      <style>{`
        .rich-text-editor .ql-toolbar {
          border-color: rgba(255,255,255,0.08);
          background: rgba(255,255,255,0.02);
          border-radius: 8px 8px 0 0;
        }
        .rich-text-editor .ql-toolbar .ql-stroke { stroke: #a1a1aa; }
        .rich-text-editor .ql-toolbar .ql-fill { fill: #a1a1aa; }
        .rich-text-editor .ql-toolbar .ql-picker-label { color: #a1a1aa; }
        .rich-text-editor .ql-toolbar button:hover .ql-stroke { stroke: #d4d4d8; }
        .rich-text-editor .ql-toolbar button:hover .ql-fill { fill: #d4d4d8; }
        .rich-text-editor .ql-toolbar .ql-active .ql-stroke { stroke: #e4e4e7; }
        .rich-text-editor .ql-toolbar .ql-active .ql-fill { fill: #e4e4e7; }
        .rich-text-editor .ql-container {
          border-color: rgba(255,255,255,0.08);
          background: rgba(255,255,255,0.04);
          border-radius: 0 0 8px 8px;
          color: #d4d4d8;
          font-family: inherit;
          font-size: 14px;
        }
        .rich-text-editor .ql-editor {
          min-height: 200px;
          color: #d4d4d8;
        }
        .rich-text-editor .ql-editor.ql-blank::before { color: #52525b; }
        .rich-text-editor .ql-editor h1, .ql-editor h2, .ql-editor h3 { color: #e4e4e7; }
        .rich-text-editor .ql-editor a { color: #60a5fa; }
        .rich-text-editor .ql-editor code { background: rgba(255,255,255,0.06); color: #f87171; padding: 2px 4px; border-radius: 4px; }
        .rich-text-editor .ql-editor pre { background: rgba(0,0,0,0.4); border-radius: 8px; padding: 12px; }
        .rich-text-editor .ql-editor blockquote { border-left: 3px solid rgba(255,255,255,0.15); color: #a1a1aa; }
        .rich-text-editor .ql-snow .ql-picker-options { background: #1a1a1a; border-color: rgba(255,255,255,0.08); }
        .rich-text-editor .ql-snow .ql-picker-item:hover { color: #e4e4e7; }
      `}</style>
      <ReactQuill
        theme="snow"
        value={value}
        onChange={onChange}
        modules={modules}
        formats={formats}
        placeholder={placeholder || "Write your content here..."}
      />
    </div>
  );
}
