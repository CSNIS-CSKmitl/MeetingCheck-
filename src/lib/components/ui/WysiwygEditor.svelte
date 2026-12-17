<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { Editor } from "@tiptap/core";
  import StarterKit from "@tiptap/starter-kit";
  import {
    Bold,
    Code,
    Heading1,
    Heading2,
    Heading3,
    Italic,
    List,
    ListOrdered,
    Minus,
    Quote,
    Redo2,
    Strikethrough,
    Undo2,
  } from "lucide-svelte";

  interface Props {
    value: string;
    placeholder?: string;
    minHeight?: string;
    onchange: (html: string) => void;
  }

  let {
    value,
    placeholder = "พิมพ์รายละเอียดที่นี่...",
    minHeight = "min-h-[220px]",
    onchange,
  }: Props = $props();

  let element: HTMLDivElement | undefined = $state();
  let editor: Editor | undefined = $state();
  let activeTick = $state(0);

  onMount(() => {
    if (!element) return;
    editor = new Editor({
      element,
      extensions: [StarterKit],
      content: value || "",
      editorProps: {
        attributes: {
          class: `prose prose-sm prose-invert max-w-none ${minHeight} p-4 text-sm text-zinc-200 focus:outline-none [&_h1]:text-lg [&_h1]:font-semibold [&_h1]:text-zinc-100 [&_h1]:mt-3 [&_h1]:mb-1.5 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-zinc-100 [&_h2]:mt-2.5 [&_h2]:mb-1 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-zinc-100 [&_h3]:mt-2 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-zinc-600 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-zinc-400 [&_code]:rounded [&_code]:bg-zinc-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-zinc-200 [&_hr]:my-3 [&_hr]:border-white/10`,
          "data-placeholder": placeholder,
        },
      },
      onTransaction: () => {
        activeTick += 1;
      },
      onUpdate: ({ editor: ed }) => {
        onchange(ed.getHTML());
      },
    });
  });

  onDestroy(() => {
    editor?.destroy();
  });

  function isActive(name: string, attrs?: Record<string, unknown>): boolean {
    void activeTick;
    return editor?.isActive(name, attrs) ?? false;
  }
</script>

<div class="overflow-hidden rounded-xl border border-white/10 bg-zinc-950/80 focus-within:border-zinc-500">
  <div class="flex flex-wrap items-center gap-0.5 border-b border-white/[0.08] bg-zinc-900/70 px-2.5 py-1.5">
    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
      class="rounded-md p-1.5 transition {isActive('heading', { level: 1 })
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="หัวข้อใหญ่ (H1)"
    >
      <Heading1 class="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
      class="rounded-md p-1.5 transition {isActive('heading', { level: 2 })
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="หัวข้อรอง (H2)"
    >
      <Heading2 class="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
      class="rounded-md p-1.5 transition {isActive('heading', { level: 3 })
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="หัวข้อย่อย (H3)"
    >
      <Heading3 class="h-3.5 w-3.5" />
    </button>

    <div class="mx-1 h-4 w-px bg-white/10"></div>

    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleBold().run()}
      class="rounded-md p-1.5 transition {isActive('bold')
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="ตัวหนา (Bold)"
    >
      <Bold class="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleItalic().run()}
      class="rounded-md p-1.5 transition {isActive('italic')
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="ตัวเอียง (Italic)"
    >
      <Italic class="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleStrike().run()}
      class="rounded-md p-1.5 transition {isActive('strike')
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="ขีดฆ่า (Strikethrough)"
    >
      <Strikethrough class="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleCode().run()}
      class="rounded-md p-1.5 transition {isActive('code')
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="โค้ด / ข้อความเน้น"
    >
      <Code class="h-3.5 w-3.5" />
    </button>

    <div class="mx-1 h-4 w-px bg-white/10"></div>

    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleBulletList().run()}
      class="rounded-md p-1.5 transition {isActive('bulletList')
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="รายการแบบจุด"
    >
      <List class="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleOrderedList().run()}
      class="rounded-md p-1.5 transition {isActive('orderedList')
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="รายการแบบตัวเลข"
    >
      <ListOrdered class="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onclick={() => editor?.chain().focus().toggleBlockquote().run()}
      class="rounded-md p-1.5 transition {isActive('blockquote')
        ? 'bg-zinc-100 text-zinc-950'
        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}"
      title="อ้างอิง"
    >
      <Quote class="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onclick={() => editor?.chain().focus().setHorizontalRule().run()}
      class="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
      title="เส้นคั่น"
    >
      <Minus class="h-3.5 w-3.5" />
    </button>

    <div class="mx-1 h-4 w-px bg-white/10"></div>

    <button
      type="button"
      onclick={() => editor?.chain().focus().undo().run()}
      class="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
      title="ย้อนกลับ"
    >
      <Undo2 class="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onclick={() => editor?.chain().focus().redo().run()}
      class="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
      title="ทำซ้ำ"
    >
      <Redo2 class="h-3.5 w-3.5" />
    </button>
  </div>

  <div bind:this={element}></div>
</div>
