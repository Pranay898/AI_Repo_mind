import React, { useState, useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import {
  FolderGit2,
  Share2,
  FolderTree,
  Cpu,
  Globe,
  Database,
  Package,
  GraduationCap,
  RefreshCw,
  ChevronRight,
  ChevronDown,
  FileCode,
  Folder,
  AlertCircle,
  Sun,
  Moon,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  Copy,
  Check,
  Bot,
  KeyRound,
  Terminal,
  Layers,
  Code,
  Sparkles,
  ArrowUp,
  PanelLeft,
  PanelLeftClose,
  Plus,
  MessageSquare,
  GitBranch
} from 'lucide-react';

mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'loose',
  suppressErrorRendering: true,
  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Mono", ui-monospace, monospace'
});

const API_BASE = (((import.meta as any).env?.VITE_API_BASE_URL as string) || '').replace(/\/+$/, '');

/**
 * Returns or initializes a persistent anonymous session token for user chat isolation.
 */
function getSessionToken(): string {
  let token = localStorage.getItem('gitly_session_token');
  if (!token) {
    token = 'usr_' + Math.random().toString(36).substring(2, 12) + '_' + Date.now();
    localStorage.setItem('gitly_session_token', token);
  }
  return token;
}

/**
 * Formats any ISO/UTC date or timestamp to Indian Standard Time (IST, UTC+5:30).
 */
function formatToIST(dateInput?: string | Date | null): string {
  if (!dateInput) {
    return new Date().toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }) + ' IST';
  }
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }) + ' IST';
}

/**
 * Strips all HTML tags and unescapes entities safely.
 */
function stripHtml(text: string): string {
  if (!text) return '';
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?[a-zA-Z][a-zA-Z0-9]*(?:\s+[^>]*)?\/?>/g, ' ')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses inline markdown: bold, italic, code pills, and arrows.
 */
function renderInlineText(raw: string, isDark: boolean): React.ReactNode[] {
  if (!raw) return [];

  const text = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?[a-zA-Z][a-zA-Z0-9]*(?:\s+[^>]*)?\/?>/g, ' ')
    .replace(/\s*-->\s*/g, ' → ')
    .replace(/\s*->\s*/g, ' → ');

  const codeParts = text.split(/(`[^`]+`)/g);
  const nodes: React.ReactNode[] = [];
  let keyIndex = 0;

  for (const part of codeParts) {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      const codeVal = part.slice(1, -1).trim();
      nodes.push(
        <code
          key={`code-${keyIndex++}`}
          className={`px-1.5 py-0.5 mx-0.5 rounded-md text-[11px] font-mono font-medium border ${
            isDark
              ? 'bg-white/[0.08] text-emerald-400 border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
              : 'bg-black/[0.04] text-emerald-700 border-black/10'
          }`}
        >
          {codeVal}
        </code>
      );
      continue;
    }

    const boldParts = part.split(/(\*\*[^*]+\*\*|__[^_]+__)/g);

    for (const bPart of boldParts) {
      if ((bPart.startsWith('**') && bPart.endsWith('**')) || (bPart.startsWith('__') && bPart.endsWith('__'))) {
        const boldVal = bPart.slice(2, -2).replace(/[*_]/g, '').trim();
        nodes.push(
          <strong key={`b-${keyIndex++}`} className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {boldVal}
          </strong>
        );
        continue;
      }

      const italicParts = bPart.split(/(?:^|[^\w])(\*[^*]+\*|_[^_]+_)(?:$|[^\w])/g);

      for (const iPart of italicParts) {
        if ((iPart.startsWith('*') && iPart.endsWith('*') && iPart.length > 2) ||
            (iPart.startsWith('_') && iPart.endsWith('_') && iPart.length > 2)) {
          const italicVal = iPart.slice(1, -1).replace(/[*_]/g, '').trim();
          nodes.push(
            <em key={`i-${keyIndex++}`} className={`italic ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {italicVal}
            </em>
          );
          continue;
        }

        const cleanedPlain = iPart
          .replace(/[*_`>#]/g, '')
          .replace(/&gt;/g, '>')
          .replace(/&lt;/g, '<');

        if (cleanedPlain) {
          nodes.push(<React.Fragment key={`t-${keyIndex++}`}>{cleanedPlain}</React.Fragment>);
        }
      }
    }
  }

  return nodes;
}

let mermaidSeq = 0;

/**
 * Interactive Mermaid Architecture Diagram Viewer with Liquid Glass viewport.
 */
function MermaidChart({ chart, title, isDark = true }: { chart?: string; title?: string; isDark?: boolean }) {
  const [svgContent, setSvgContent] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [copied, setCopied] = useState<boolean>(false);
  const [showRaw, setShowRaw] = useState<boolean>(false);

  useEffect(() => {
    let isCancelled = false;
    const seq = ++mermaidSeq;

    const renderDiagram = async () => {
      const code = (chart || '').trim();
      if (!code) {
        if (!isCancelled) {
          setSvgContent('');
          setRenderError(null);
        }
        return;
      }
      setRenderError(null);

      const cleanCode = code
        .replace(/&/g, 'and')
        .replace(/\|"([^"]+)"\|/g, '|$1|')
        .replace(/-\.->\|"([^"]+)"\|/g, '-.->|$1|')
        .replace(/-->\|"([^"]+)"\|/g, '-->|$1|')
        .replace(/\\n/g, '<br/>')
        .trim();

      const id = 'mmd_' + seq + '_' + Math.random().toString(36).substring(2, 8);

      try {
        const { svg } = await mermaid.render(id, cleanCode);
        if (!isCancelled) {
          setSvgContent(svg);
          setRenderError(null);
        }
      } catch (err: any) {
        console.warn('Initial Mermaid render warning, attempting fallback render:', err);
        try {
          const fallbackCode = cleanCode
            .replace(/classDef.*$/gm, '')
            .replace(/:::[\w]+/g, '')
            .trim();
          const fallbackId = 'mmd_fb_' + seq + '_' + Math.random().toString(36).substring(2, 8);
          const { svg: fbSvg } = await mermaid.render(fallbackId, fallbackCode);
          if (!isCancelled) {
            setSvgContent(fbSvg);
            setRenderError(null);
          }
        } catch (e2: any) {
          console.error('All Mermaid render attempts failed:', e2);
          if (!isCancelled) {
            setRenderError(err?.message || 'Syntax error rendering diagram');
            setSvgContent('');
          }
        }
      }
    };

    renderDiagram();

    return () => {
      isCancelled = true;
    };
  }, [chart]);

  const handleCopy = () => {
    if (!chart) return;
    navigator.clipboard.writeText(chart);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`rounded-3xl overflow-hidden transition-all duration-300 ${
      isDark ? 'liquid-glass' : 'liquid-glass-light'
    }`}>
      {/* Header bar */}
      <div className={`px-5 py-3.5 border-b flex items-center justify-between ${
        isDark ? 'border-white/10 bg-white/[0.03]' : 'border-black/[0.06] bg-white/40'
      }`}>
        <div className="flex items-center space-x-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)] animate-pulse" />
          <span className={`text-xs font-medium tracking-tight ${isDark ? 'text-white/90' : 'text-slate-800'}`}>
            {title || 'Repository Architecture Topology'}
          </span>
        </div>

        {/* Floating Glass Zoom Pill Controls */}
        <div className={`flex items-center space-x-1 px-1.5 py-1 rounded-full border ${
          isDark ? 'bg-white/[0.06] border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]' : 'bg-white/80 border-black/[0.08] shadow-sm'
        }`}>
          <button
            onClick={() => setZoom(z => Math.max(0.4, z - 0.15))}
            className={`p-1.5 rounded-full transition-transform active:scale-90 ${
              isDark ? 'hover:bg-white/10 text-slate-300 hover:text-white' : 'hover:bg-black/5 text-slate-600'
            }`}
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className={`text-[11px] font-mono px-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom(z => Math.min(2.5, z + 0.15))}
            className={`p-1.5 rounded-full transition-transform active:scale-90 ${
              isDark ? 'hover:bg-white/10 text-slate-300 hover:text-white' : 'hover:bg-black/5 text-slate-600'
            }`}
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className={`w-[1px] h-3.5 mx-1 ${isDark ? 'bg-white/10' : 'bg-black/10'}`} />
          <button
            onClick={() => setZoom(1)}
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition ${
              isDark ? 'hover:bg-white/10 text-slate-300 hover:text-white' : 'hover:bg-black/5 text-slate-600'
            }`}
            title="Reset Zoom"
          >
            Reset
          </button>
          <button
            onClick={handleCopy}
            className={`p-1.5 rounded-full transition-transform active:scale-90 ${
              isDark ? 'hover:bg-white/10 text-slate-300 hover:text-white' : 'hover:bg-black/5 text-slate-600'
            }`}
            title="Copy Mermaid Source"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div className={`p-8 overflow-auto flex items-center justify-center min-h-[420px] transition-all ${
        isDark ? 'bg-black/20' : 'bg-slate-50/50'
      }`}>
        {svgContent ? (
          <div
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.2s cubic-bezier(0.16,1,0.3,1)' }}
            className="w-full flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        ) : renderError ? (
          <div className="text-center p-6 space-y-3">
            <div className="text-xs font-mono text-rose-400">Unable to render visual topology: {renderError}</div>
            <button
              onClick={() => setShowRaw(true)}
              className="text-xs text-slate-400 hover:text-white underline font-mono"
            >
              Inspect Mermaid Source
            </button>
          </div>
        ) : (
          <div className="flex items-center space-x-2 text-xs text-slate-400 font-mono">
            <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
            <span>Rendering Liquid Glass diagram...</span>
          </div>
        )}
      </div>

      {showRaw && (
        <div className={`p-5 border-t font-mono text-xs overflow-x-auto ${
          isDark ? 'bg-black/40 border-white/10 text-slate-300' : 'bg-slate-100 border-black/10 text-slate-700'
        }`}>
          <div className="flex justify-between items-center mb-2">
            <span className="font-semibold text-emerald-400">Mermaid Raw Source:</span>
            <button
              onClick={() => setShowRaw(false)}
              className="text-[11px] text-slate-400 hover:text-white underline"
            >
              Close
            </button>
          </div>
          <pre className="whitespace-pre">{chart}</pre>
        </div>
      )}
    </div>
  );
}

/**
 * Modern Apple-style Markdown & Code Block Viewer.
 */
function MarkdownViewer({ content, isDark = true }: { content: string; isDark?: boolean }) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!content) return null;

  const blocks = content.split(/(```[\s\S]*?```)/g);

  const handleCopy = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-3.5">
      {blocks.map((block, blockIdx) => {
        // Fenced Code Block
        if (block.startsWith('```') && block.endsWith('```')) {
          const lines = block.slice(3, -3).trim().split('\n');
          const firstLine = lines[0]?.trim() || '';
          const hasLang = /^[a-zA-Z0-9_-]+$/.test(firstLine);
          const language = (hasLang ? firstLine : 'code').toLowerCase();
          const codeString = hasLang ? lines.slice(1).join('\n') : lines.join('\n');
          const trimmedCode = codeString.trim();

          const isMermaid =
            language === 'mermaid' ||
            trimmedCode.startsWith('flowchart') ||
            trimmedCode.startsWith('graph ') ||
            trimmedCode.startsWith('sequenceDiagram') ||
            trimmedCode.startsWith('classDiagram') ||
            trimmedCode.startsWith('erDiagram') ||
            trimmedCode.startsWith('stateDiagram');

          if (isMermaid) {
            return (
              <div key={blockIdx} className="my-4">
                <MermaidChart chart={codeString} title="Gitly AI Generated Diagram" isDark={isDark} />
              </div>
            );
          }

          return (
            <div
              key={blockIdx}
              className={`rounded-2xl overflow-hidden my-3.5 font-mono text-xs border ${
                isDark
                  ? 'bg-[#0D111A]/90 border-white/10 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)]'
                  : 'bg-slate-900 border-slate-700 text-slate-100 shadow-md'
              }`}
            >
              <div
                className={`px-4 py-2.5 border-b flex items-center justify-between text-[11px] ${
                  isDark ? 'border-white/10 bg-white/[0.04] text-slate-400' : 'border-slate-800 bg-slate-800 text-slate-400'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="font-semibold uppercase tracking-wider text-slate-300">{language}</span>
                </div>
                <button
                  onClick={() => handleCopy(codeString, blockIdx)}
                  className={`px-2.5 py-1 rounded-full text-[11px] flex items-center space-x-1.5 border transition ${
                    isDark
                      ? 'border-white/10 hover:bg-white/10 text-slate-300'
                      : 'border-slate-700 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  {copiedIndex === blockIdx ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy code</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto leading-relaxed text-slate-200 selection:bg-emerald-500/30">
                {codeString}
              </pre>
            </div>
          );
        }

        // Prose lines
        const lines = block.split(/\r?\n/);
        return (
          <div key={blockIdx} className="space-y-2.5">
            {lines.map((rawLine, lIdx) => {
              const trimmed = rawLine.trim();
              if (!trimmed) return null;

              // Headings
              const headMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
              if (headMatch) {
                const level = headMatch[1].length;
                const titleText = headMatch[2].replace(/[#*`]/g, '').trim();
                return (
                  <div key={lIdx} className="pt-2 pb-0.5">
                    <div
                      className={`font-semibold tracking-tight ${
                        level === 1
                          ? `text-base ${isDark ? 'text-white' : 'text-slate-900'} border-b ${isDark ? 'border-white/10' : 'border-slate-200'} pb-1`
                          : level === 2
                          ? `text-sm ${isDark ? 'text-white' : 'text-slate-900'}`
                          : `text-xs ${isDark ? 'text-slate-200' : 'text-slate-800'}`
                      }`}
                    >
                      {titleText}
                    </div>
                  </div>
                );
              }

              // Blockquote
              if (trimmed.startsWith('>')) {
                const quoteText = trimmed.replace(/^>\s*/, '');
                return (
                  <div
                    key={lIdx}
                    className={`pl-3.5 py-1.5 border-l-2 rounded-r-xl text-xs italic ${
                      isDark ? 'border-emerald-400 text-slate-300 bg-white/[0.02]' : 'border-emerald-500 text-slate-700 bg-emerald-50/50'
                    }`}
                  >
                    {renderInlineText(quoteText, isDark)}
                  </div>
                );
              }

              // Bullet List
              const bulletMatch = trimmed.match(/^([-*•])\s+(.+)$/);
              if (bulletMatch) {
                return (
                  <div key={lIdx} className="flex items-start space-x-2.5 pl-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)] mt-1.5 shrink-0" />
                    <div className={`text-xs leading-relaxed flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {renderInlineText(bulletMatch[2], isDark)}
                    </div>
                  </div>
                );
              }

              // Numbered List
              const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
              if (numMatch) {
                return (
                  <div key={lIdx} className="flex items-start space-x-2 pl-1">
                    <span
                      className={`w-4 h-4 rounded-full text-[10px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                        isDark ? 'bg-white/10 text-emerald-400 border border-white/10' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {numMatch[1]}
                    </span>
                    <div className={`text-xs leading-relaxed flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {renderInlineText(numMatch[2], isDark)}
                    </div>
                  </div>
                );
              }

              // Standard Paragraph
              return (
                <p key={lIdx} className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {renderInlineText(trimmed, isDark)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Formats raw file size in bytes to human-readable format.
 */
function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

/**
 * File tree item for the repository explorer
 */
function FileTreeItem({
  node,
  onSelect,
  selectedPath,
  isDark
}: {
  node: any;
  onSelect: (node: any) => void;
  selectedPath?: string;
  isDark: boolean;
}) {
  const [open, setOpen] = useState(false);
  const isDir = Boolean(node.children);
  const isSelected = selectedPath === node.path;

  return (
    <div className="text-xs">
      <div
        onClick={() => {
          if (isDir) setOpen(!open);
          onSelect(node);
        }}
        className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-mono cursor-pointer transition select-none ${
          isSelected
            ? isDark
              ? 'bg-white/15 text-emerald-300 font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
              : 'bg-emerald-50 text-emerald-700 font-medium'
            : isDark
            ? 'hover:bg-white/[0.06] text-slate-300'
            : 'hover:bg-slate-100 text-slate-700'
        }`}
      >
        {isDir ? (
          <div className="flex items-center space-x-1 shrink-0">
            {open ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
            <Folder className="w-3.5 h-3.5 text-amber-400/90" />
          </div>
        ) : (
          <FileCode className="w-3.5 h-3.5 text-emerald-400/80 ml-4 shrink-0" />
        )}
        <span className="truncate">{node.name}</span>
        {node.sizeBytes > 0 && <span className="text-[10px] text-slate-500 ml-auto shrink-0">{formatBytes(node.sizeBytes)}</span>}
      </div>

      {isDir && open && node.children && (
        <div className={`pl-4 ml-2.5 border-l space-y-0.5 mt-0.5 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          {node.children.map((child: any, idx: number) => (
            <FileTreeItem
              key={idx}
              node={child}
              onSelect={onSelect}
              selectedPath={selectedPath}
              isDark={isDark}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function App() {
  const [isDark, setIsDark] = useState(true);
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<any | null>(null);

  const [showKeyInput, setShowKeyInput] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [geminiActive, setGeminiActive] = useState(false);

  // Default to 'chat' (Gitly AI) when a repository is analyzed
  const [activeTab, setActiveTab] = useState<
    'chat' | 'architecture' | 'database' | 'explorer' | 'overview'
  >('chat');

  // Left sidebar toggle for ChatGPT view
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [selectedFileNode, setSelectedFileNode] = useState<any | null>(null);
  const [selectedFileContent, setSelectedFileContent] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [copiedFile, setCopiedFile] = useState(false);

  // ChatGPT State
  const [chatMessages, setChatMessages] = useState<
    Array<{ role: 'user' | 'assistant'; text: string; thoughts?: string[]; files?: string[]; engine?: string; createdAt?: string }>
  >([]);
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [cacheClearing, setCacheClearing] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Check backend health & Gemini status on load
  useEffect(() => {
    fetch(`${API_BASE}/api/v1/repositories/health`)
      .then(r => r.json())
      .then(d => {
        if (d && d.geminiConfigured) setGeminiActive(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/v1/repositories/config/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKeyInput.trim() })
      });
      const rawText = await res.text();
      let data: any = {};
      try { data = rawText ? JSON.parse(rawText) : {}; } catch {}
      setGeminiActive(Boolean(data.geminiConfigured));
      setShowKeyInput(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectFile = async (node: any) => {
    setSelectedFileNode(node);
    setCopiedFile(false);
    if (!node || node.type === 'DIRECTORY') {
      setSelectedFileContent(null);
      setFileError(null);
      return;
    }

    if (!analysis) return;
    setFileLoading(true);
    setFileError(null);
    setSelectedFileContent(null);

    try {
      const res = await fetch(`${API_BASE}/api/v1/repositories/${analysis.repositoryId}/file?path=${encodeURIComponent(node.path)}`);
      const rawText = await res.text();
      let data: any = {};
      try { data = rawText ? JSON.parse(rawText) : {}; } catch {}

      if (!res.ok) {
        throw new Error(data.message || `Failed to load file content (${res.status})`);
      }
      setSelectedFileContent(data.content ?? '');
    } catch (err: any) {
      setFileError(err.message || 'Unable to read file content');
    } finally {
      setFileLoading(false);
    }
  };

  const handleCopyFileContent = () => {
    if (!selectedFileContent) return;
    navigator.clipboard.writeText(selectedFileContent);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 2000);
  };

  const handleAnalyze = async (e?: React.FormEvent, customUrl?: string) => {
    if (e) e.preventDefault();
    const targetUrl = customUrl || repoUrl;
    if (!targetUrl.trim()) return;
    if (customUrl) setRepoUrl(customUrl);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/v1/repositories/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-Token': getSessionToken()
        },
        body: JSON.stringify({ repositoryUrl: targetUrl.trim(), branch: branch.trim() || undefined })
      });
      
      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { message: rawText };
      }

      if (!res.ok) {
        throw new Error(
          data.message ||
          (res.status === 500
            ? 'Backend service is unreachable on port 8080. Please ensure the Gitly backend is running.'
            : `Failed to analyze repository (Status ${res.status})`)
        );
      }
      setAnalysis(data);

      const findFirstFile = (nodes: any[]): any => {
        for (const n of nodes) {
          if (n.type === 'FILE') return n;
          if (n.children && n.children.length > 0) {
            const found = findFirstFile(n.children);
            if (found) return found;
          }
        }
        return null;
      };

      if (data.fileTree && data.fileTree.length > 0) {
        const first = findFirstFile(data.fileTree);
        if (first) {
          handleSelectFile(first);
        } else {
          setSelectedFileNode(data.fileTree[0]);
        }
      }
      setActiveTab('chat');

      let loadedHistory = false;
      try {
        const histRes = await fetch(`${API_BASE}/api/v1/repositories/${data.repositoryId}/chat-history`, {
          headers: { 'X-Session-Token': getSessionToken() }
        });
        if (histRes.ok) {
          const histData = await histRes.json();
          if (Array.isArray(histData) && histData.length > 0) {
            setChatMessages(histData.map((m: any) => ({
              role: m.role,
              text: m.text,
              thoughts: m.agentThoughts,
              files: m.referencedFiles,
              engine: m.engine,
              createdAt: m.createdAt
            })));
            loadedHistory = true;
          }
        }
      } catch (e) {
        console.warn('Could not load chat history:', e);
      }

      if (!loadedHistory) {
        setChatMessages([
          {
            role: 'assistant',
            createdAt: new Date().toISOString(),
            thoughts: data.agentThinkingSteps || [
              `Scanned ${data.totalFiles} files across ${data.totalDirectories} directories`,
              `Identified primary language: ${Object.keys(data.languageDistribution || {})[0] || 'Unknown'}`,
              `Mapped architecture into interactive visual topology`
            ],
            text: `👋 Welcome! I am **Gitly AI**, your codebase intelligence copilot for **${data.repositoryName}**.\n\n`
              + `- **Language Stack:** ${Object.keys(data.languageDistribution || {}).join(', ') || 'Multi-language'}\n`
              + `- **Frameworks:** ${(data.detectedFrameworks || []).join(', ') || 'Standard'}\n`
              + `- **Persistence:** ${data.databaseInfo?.databaseTechnology || 'Application State'}\n\n`
              + `Ask me anything about this repository, request interactive architecture diagrams, or pick a deep-dive topic to explore:`
          }
        ]);
      }
    } catch (err: any) {
      setError(err.message || 'Could not analyze repository');
    } finally {
      setLoading(false);
    }
  };

  const askQuestion = async (questionText: string) => {
    if (!questionText.trim() || !analysis) return;

    const userMsg = questionText.trim();
    const userTime = new Date().toISOString();
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg, createdAt: userTime }]);
    setChatQuestion('');
    setChatLoading(true);

    try {
      const history = chatMessages.map(m => ({ role: m.role, text: m.text }));

      const res = await fetch(`${API_BASE}/api/v1/repositories/${analysis.repositoryId}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-Token': getSessionToken()
        },
        body: JSON.stringify({
          question: userMsg,
          history: history.slice(-6),
          apiKey: apiKeyInput.trim() || undefined
        })
      });
      const rawText = await res.text();
      let data: any = {};
      try { data = rawText ? JSON.parse(rawText) : {}; } catch { data = { message: rawText }; }

      if (res.ok) {
        setChatMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            text: data.answer,
            thoughts: data.agentThoughts,
            files: data.referencedFiles,
            engine: data.engine,
            createdAt: new Date().toISOString()
          }
        ]);
      } else {
        setChatMessages(prev => [
          ...prev,
          { role: 'assistant', text: 'Error: ' + (data.message || `Server error (${res.status}). Verify backend is running.`) }
        ]);
      }
    } catch (err: any) {
      setChatMessages(prev => [...prev, { role: 'assistant', text: 'Network connection failed. Please verify backend is running on port 8080.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleClearCache = async () => {
    if (!analysis) return;
    const confirmClear = window.confirm(
      `Clear cached clone and database analysis for ${analysis.repositoryName}? This will purge local files and force a fresh analysis.`
    );
    if (!confirmClear) return;

    setCacheClearing(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/repositories/${analysis.repositoryId}/cache`, {
        method: 'DELETE'
      });
      const rawText = await res.text();
      let data: any = {};
      try { data = rawText ? JSON.parse(rawText) : {}; } catch { data = { message: rawText }; }

      if (res.ok) {
        alert('Repository cache cleared successfully! Re-analyzing repository now...');
        handleAnalyze();
      } else {
        alert('Failed to clear cache: ' + (data.message || `Server error (${res.status})`));
      }
    } catch (err: any) {
      alert('Error clearing cache: ' + err.message);
    } finally {
      setCacheClearing(false);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    askQuestion(chatQuestion);
  };

  const handleResetToNewChat = () => {
    if (!analysis) return;
    setChatMessages([
      {
        role: 'assistant',
        text: `👋 New conversation started for **${analysis.repositoryName}**. Ask me any question about the codebase, request diagrams, or select a topic to begin.`
      }
    ]);
  };

  const handleSwitchRepo = () => {
    setAnalysis(null);
    setRepoUrl('');
    setBranch('');
    setChatMessages([]);
    setError(null);
  };

  const defaultQuestions = [
    {
      id: 'diagram',
      title: 'Architecture Topology',
      description: 'Generate interactive Mermaid architecture & data flow',
      icon: Share2,
      prompt: 'Generate a detailed Mermaid diagram illustrating the end-to-end data flow and architecture of this repository.'
    },
    {
      id: 'components',
      title: 'Components & Modules',
      description: 'Explore primary source layers and responsibilities',
      icon: Cpu,
      prompt: 'Break down the core components, modules, and folder architecture of this repository and their responsibilities.'
    },
    {
      id: 'apis',
      title: 'APIs & Endpoints',
      description: 'Inspect all endpoints, HTTP controllers, and handlers',
      icon: Globe,
      prompt: 'List all API endpoints, routes, controllers, and functions discovered in this repository with their methods, parameters, and roles.'
    },
    {
      id: 'database',
      title: 'Data Models & Schemas',
      description: 'Examine collections, entities, and persistence flow',
      icon: Database,
      prompt: 'Explain the database models, collections, persistence layer, and data query flows configured in this repository.'
    },
    {
      id: 'dependencies',
      title: 'Dependencies & Stack',
      description: 'Audit external packages, frameworks, and libraries',
      icon: Package,
      prompt: 'Audit all external dependencies, libraries, and frameworks used in this project and explain what each is used for.'
    },
    {
      id: 'onboarding',
      title: '5-Day Developer Guide',
      description: 'Local setup commands and 5-day onboarding plan',
      icon: GraduationCap,
      prompt: 'Generate a comprehensive 5-day developer onboarding guide: prerequisites, local setup steps, architecture mental model, and how to make the first code contribution.'
    }
  ];

  const navTabs = [
    { id: 'chat', label: 'Gitly Copilot', icon: Sparkles, count: null },
    { id: 'architecture', label: 'Architecture', icon: Share2, count: null },
    { id: 'database', label: 'Data Models', icon: Database, count: analysis?.databaseInfo?.detectedModels?.length || null },
    { id: 'explorer', label: 'Files', icon: FolderTree, count: analysis?.totalFiles || null },
    { id: 'overview', label: 'Overview', icon: Layers, count: null }
  ] as const;

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-300 relative selection:bg-emerald-500/25 ${
      isDark ? 'bg-[#05070A] text-[#f2f4f8]' : 'bg-[#F4F6FB] text-[#0A0D14]'
    }`}>
      {/* Liquid Ambient Lighting Orbs */}
      <div className="ambient-glow w-[520px] h-[520px] bg-emerald-500/[0.08] top-[-100px] left-[15%]" />
      <div className="ambient-glow w-[600px] h-[600px] bg-teal-500/[0.05] top-[30%] right-[10%]" />
      <div className="ambient-glow w-[480px] h-[480px] bg-indigo-500/[0.04] bottom-[-80px] left-[30%]" />

      {/* ========================================================================= */}
      {/* FLOATING LIQUID GLASS NAVIGATION BAR                                      */}
      {/* ========================================================================= */}
      <header className="sticky top-3 mx-3 sm:mx-6 z-40 transition-all duration-300">
        <div className={`px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3 ${
          isDark ? 'liquid-glass' : 'liquid-glass-light'
        }`}>
          {/* Left: Brand & Sidebar Toggle */}
          <div className="flex items-center space-x-3 shrink-0">
            {analysis && (
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className={`p-2 rounded-xl transition-all duration-200 active:scale-90 ${
                  isDark
                    ? 'hover:bg-white/10 text-slate-300 hover:text-white'
                    : 'hover:bg-black/5 text-slate-700'
                }`}
                title={sidebarOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
              >
                {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
              </button>
            )}

            <div
              className="flex items-center space-x-2.5 cursor-pointer group"
              onClick={() => analysis && setActiveTab('chat')}
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-black font-bold shadow-[0_4px_16px_rgba(52,211,153,0.35),inset_0_1px_0_rgba(255,255,255,0.4)] group-hover:scale-105 transition-transform duration-300">
                <Bot className="w-4 h-4 text-[#05070A]" />
              </div>
              <div className="flex items-center space-x-1.5">
                <span className={`font-semibold text-sm tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Gitly
                </span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold border ${
                  isDark
                    ? 'bg-emerald-400/15 text-emerald-300 border-emerald-400/25 shadow-[0_0_10px_rgba(52,211,153,0.2)]'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}>
                  AI
                </span>
              </div>
            </div>

            {/* Active Repository Pill */}
            {analysis && (
              <div className="hidden md:flex items-center space-x-2 pl-3 border-l border-white/10">
                <div className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-mono border ${
                  isDark ? 'bg-white/[0.04] border-white/10 text-slate-200' : 'bg-black/[0.04] border-black/10 text-slate-800'
                }`}>
                  <GitBranch className="w-3 h-3 text-emerald-400" />
                  <span className="truncate max-w-[140px] font-medium">{analysis.repositoryName}</span>
                  <span className="text-[10px] text-slate-400">• {analysis.branch || 'main'}</span>
                </div>

                <button
                  onClick={handleSwitchRepo}
                  className={`text-[11px] font-medium px-2 py-1 rounded-lg transition ${
                    isDark ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-500 hover:text-slate-900 hover:bg-black/5'
                  }`}
                >
                  Switch
                </button>

                <button
                  onClick={handleClearCache}
                  disabled={cacheClearing}
                  className={`text-[11px] transition flex items-center space-x-1 px-2 py-1 rounded-lg border ${
                    isDark
                      ? 'border-white/10 hover:border-rose-500/30 text-slate-400 hover:text-rose-300 hover:bg-rose-500/10'
                      : 'border-black/10 hover:border-rose-400 text-slate-600 hover:text-rose-600 hover:bg-rose-50'
                  }`}
                  title="Purge local cache & re-analyze repository"
                >
                  <RefreshCw className={`w-3 h-3 ${cacheClearing ? 'animate-spin text-rose-400' : ''}`} />
                  <span className="hidden lg:inline">Clear Cache</span>
                </button>
              </div>
            )}
          </div>

          {/* Center: Floating Pill Navigation Tabs (When Analyzed) */}
          {analysis && (
            <nav className={`flex items-center p-1 rounded-full border overflow-x-auto ${
              isDark ? 'bg-black/25 border-white/10' : 'bg-black/5 border-black/10'
            }`}>
              {navTabs.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 select-none ${
                      isActive
                        ? isDark
                          ? 'bg-white/15 text-white font-semibold shadow-[0_2px_12px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.25)]'
                          : 'bg-white text-slate-900 font-semibold shadow-sm'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-black/5'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-400' : ''}`} />
                    <span>{tab.label}</span>
                    {tab.count !== null && (
                      <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                        isActive
                          ? isDark ? 'bg-emerald-400/20 text-emerald-300' : 'bg-emerald-100 text-emerald-700'
                          : isDark ? 'bg-white/5 text-slate-400' : 'bg-black/5 text-slate-500'
                      }`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right: API Key & Theme Controls */}
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => setShowKeyInput(!showKeyInput)}
              className={`px-3 py-1.5 rounded-full text-xs font-mono border transition-all duration-200 flex items-center space-x-1.5 ${
                geminiActive
                  ? isDark
                    ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.15)]'
                    : 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
                  : isDark
                  ? 'border-white/10 hover:bg-white/10 text-slate-300'
                  : 'border-black/10 hover:bg-black/5 text-slate-700'
              }`}
              title="Configure Gemini API Key"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{geminiActive ? 'Gemini Live' : 'Set Gemini Key'}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${
                geminiActive ? 'bg-emerald-400 shadow-[0_0_6px_#34d399] animate-pulse' : 'bg-amber-400'
              }`} />
            </button>

            <button
              onClick={() => setIsDark(!isDark)}
              className={`p-2 rounded-full border transition-all duration-200 active:scale-90 ${
                isDark
                  ? 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]'
                  : 'border-black/10 bg-white hover:bg-slate-100 text-slate-700 shadow-sm'
              }`}
              title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>
          </div>
        </div>
      </header>

      {/* Floating API Key Modal */}
      {showKeyInput && (
        <div className="mx-3 sm:mx-6 mt-2 z-30 transition-all duration-300">
          <form
            onSubmit={handleSaveApiKey}
            className={`px-5 py-3 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs ${
              isDark ? 'liquid-glass' : 'liquid-glass-light'
            }`}
          >
            <div className={`flex items-center space-x-2.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              <KeyRound className="w-4 h-4 text-emerald-400" />
              <span><strong>Gemini Live Reasoning:</strong> Enter your API key for cloud reasoning:</span>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="password"
                value={apiKeyInput}
                onChange={e => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                className={`rounded-xl px-3.5 py-1.5 text-xs font-mono border focus:outline-none focus:ring-2 focus:ring-emerald-400/40 w-64 ${
                  isDark
                    ? 'bg-black/40 border-white/15 text-white placeholder-slate-500'
                    : 'bg-white border-black/15 text-slate-900 placeholder-slate-400'
                }`}
              />
              <button
                type="submit"
                className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-95 text-black font-semibold text-xs px-4 py-1.5 rounded-xl shadow-[0_4px_12px_rgba(52,211,153,0.3)] transition-all active:scale-95"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setShowKeyInput(false)}
                className={`text-xs px-2.5 py-1.5 rounded-lg transition ${
                  isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. LIQUID GLASS LANDING PAGE                                              */}
      {/* ========================================================================= */}
      {!analysis ? (
        <main className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-3xl mx-auto w-full relative z-10 my-auto">
          {/* Centered Apple-style App Squircle */}
          <div className="relative mb-8 group">
            <div className="w-20 h-20 rounded-[28px] bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-black shadow-[0_16px_40px_rgba(52,211,153,0.35),inset_0_2px_0_rgba(255,255,255,0.45)] transform group-hover:scale-105 transition-all duration-300">
              <Bot className="w-10 h-10 text-[#05070A]" />
            </div>
            <div className="absolute inset-0 rounded-[28px] border border-white/25 pointer-events-none" />
          </div>

          <h1 className={`text-3xl md:text-5xl font-semibold tracking-tight mb-3 ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Visual intelligence for any repository.
          </h1>

          <p className={`text-sm md:text-base max-w-lg mx-auto mb-10 leading-relaxed font-normal ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            Inspect architecture topology, query data models, and understand full codebases with Apple-grade Liquid Glass simplicity.
          </p>

          {/* Liquid Glass Search Pill */}
          <form
            onSubmit={handleAnalyze}
            className={`w-full rounded-full p-2 pl-4 flex items-center gap-2 transition-all duration-300 ${
              isDark ? 'liquid-glass-pill hover:border-white/25' : 'liquid-glass-light-pill'
            }`}
          >
            <div className="text-slate-400 shrink-0">
              <FolderGit2 className="w-5 h-5 text-emerald-400" />
            </div>

            <input
              type="text"
              required
              value={repoUrl}
              onChange={e => setRepoUrl(e.target.value)}
              placeholder="Paste public GitHub repository URL..."
              className={`flex-1 bg-transparent px-2 py-2 text-xs md:text-sm focus:outline-none ${
                isDark ? 'text-white placeholder-slate-500' : 'text-slate-900 placeholder-slate-400'
              }`}
            />

            <input
              type="text"
              value={branch}
              onChange={e => setBranch(e.target.value)}
              placeholder="branch (opt)"
              className={`w-28 bg-transparent px-3 py-1.5 text-xs font-mono rounded-full border focus:outline-none transition-colors ${
                isDark
                  ? 'border-white/10 text-slate-200 placeholder-slate-500 focus:border-emerald-400/50'
                  : 'border-black/10 text-slate-700 placeholder-slate-400'
              }`}
            />

            <button
              type="submit"
              disabled={loading || !repoUrl.trim()}
              className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 active:scale-90 ${
                repoUrl.trim() && !loading
                  ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-black shadow-[0_4px_16px_rgba(52,211,153,0.4)] hover:brightness-105'
                  : isDark
                  ? 'bg-white/5 text-slate-600 border border-white/5 cursor-not-allowed'
                  : 'bg-black/5 text-slate-400 cursor-not-allowed'
              }`}
              title="Analyze Repository"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin text-black" /> : <ArrowUp className="w-4 h-4" />}
            </button>
          </form>

          {/* Sample quick pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-5 text-xs">
            <span className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Popular:</span>
            {[
              { label: 'react', url: 'https://github.com/facebook/react' },
              { label: 'fastapi', url: 'https://github.com/fastapi/fastapi' },
              { label: 'express', url: 'https://github.com/expressjs/express' },
              { label: 'spring-petclinic', url: 'https://github.com/spring-projects/spring-petclinic' }
            ].map(p => (
              <button
                key={p.label}
                type="button"
                onClick={() => handleAnalyze(undefined, p.url)}
                className={`px-3 py-1 rounded-full border font-mono text-[11px] transition-all duration-200 active:scale-95 ${
                  isDark
                    ? 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                    : 'bg-white border-black/10 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Loading Indicator Card */}
          {loading && (
            <div className={`mt-8 p-5 rounded-3xl flex items-center space-x-4 text-xs animate-pulse max-w-md w-full ${
              isDark ? 'liquid-glass' : 'liquid-glass-light'
            }`}>
              <div className="w-9 h-9 rounded-2xl bg-emerald-400/20 flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
              </div>
              <div className="text-left font-mono">
                <div className="font-semibold text-emerald-400">Analyzing architecture & dependencies...</div>
                <div className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Synthesizing file topology, data models, and Gitly AI copilot.
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-8 p-4 rounded-3xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-3 text-left font-mono max-w-md w-full shadow-[0_8px_24px_rgba(244,63,94,0.15)]">
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}
        </main>
      ) : (
        /* ========================================================================= */
        /* 2. REPOSITORY ANALYZED INTERFACE                                          */
        /* ========================================================================= */
        <div className="flex-1 flex flex-col overflow-hidden pt-3">
          <div className="flex-1 flex overflow-hidden">
            {/* ------------------------------------------------------------------- */}
            {/* TAB 1: GITLY AI COPILOT INTERFACE                                   */}
            {/* ------------------------------------------------------------------- */}
            {activeTab === 'chat' && (
              <div className="flex-1 flex w-full h-[calc(100vh-80px)] overflow-hidden">
                {/* Left Translucent Frosted Glass Sidebar */}
                {sidebarOpen && (
                  <aside className={`w-64 md:w-72 border-r flex flex-col shrink-0 transition-all duration-300 ${
                    isDark ? 'bg-black/30 border-white/10 backdrop-blur-xl' : 'bg-white/60 border-black/10 backdrop-blur-xl'
                  }`}>
                    {/* Top: New Chat Button */}
                    <div className="p-3 border-b border-white/5">
                      <button
                        onClick={handleResetToNewChat}
                        className={`w-full py-2.5 px-3.5 rounded-2xl border flex items-center justify-between text-xs font-medium transition-all duration-200 active:scale-98 ${
                          isDark
                            ? 'liquid-glass-interactive text-white'
                            : 'liquid-glass-light-interactive text-slate-900'
                        }`}
                      >
                        <span className="flex items-center space-x-2">
                          <Plus className="w-4 h-4 text-emerald-400" />
                          <span>New chat</span>
                        </span>
                        <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>

                    {/* Explore Deep Dives */}
                    <div className="flex-1 overflow-y-auto p-3 space-y-1">
                      <div className={`px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider font-mono ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}>
                        Deep Dives
                      </div>
                      {defaultQuestions.map(item => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => askQuestion(item.prompt)}
                            className={`w-full text-left p-2.5 rounded-2xl text-xs flex items-center space-x-2.5 transition-all duration-200 group active:scale-98 ${
                              isDark
                                ? 'hover:bg-white/[0.08] text-slate-300 hover:text-white'
                                : 'hover:bg-black/5 text-slate-700 hover:text-slate-950'
                            }`}
                          >
                            <div className="w-7 h-7 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-emerald-500/20 group-hover:border-emerald-500/30 transition-colors">
                              <Icon className="w-3.5 h-3.5 text-emerald-400" />
                            </div>
                            <div className="truncate flex-1">
                              <div className="font-medium truncate">{item.title}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Sidebar Footer: Glass Repository Card */}
                    <div className={`p-3.5 border-t text-[11px] font-mono space-y-1.5 ${
                      isDark ? 'border-white/10 bg-black/20 text-slate-400' : 'border-black/10 bg-white/40 text-slate-600'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold truncate text-slate-200">{analysis.repositoryName}</span>
                        <a
                          href={analysis.repositoryUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-emerald-400 flex items-center space-x-1 transition-colors"
                          title="Open on GitHub"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {analysis.totalFiles} files • {Object.keys(analysis.languageDistribution || {})[0] || 'Code'}
                      </div>
                    </div>
                  </aside>
                )}

                {/* Center Conversation Stream & Floating Prompt Dock */}
                <main className="flex-1 flex flex-col h-full overflow-hidden relative">
                  {/* Messages Scroll Area */}
                  <div className="flex-1 overflow-y-auto px-4 py-6">
                    <div className="max-w-3xl mx-auto space-y-6">
                      {chatMessages.length === 1 && chatMessages[0].role === 'assistant' ? (
                        /* Starter View with Liquid Glass Prompt Cards */
                        <div className="py-8 space-y-8 text-center">
                          <div className="w-14 h-14 rounded-[22px] bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-black mx-auto shadow-[0_12px_32px_rgba(52,211,153,0.35),inset_0_2px_0_rgba(255,255,255,0.4)]">
                            <Bot className="w-7 h-7 text-[#05070A]" />
                          </div>

                          <div>
                            <h2 className={`text-2xl font-semibold mb-2 tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                              What would you like to explore in {analysis.repositoryName}?
                            </h2>
                            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                              Ask architecture questions, request interactive sequence diagrams, or choose a topic:
                            </p>
                          </div>

                          {/* 4 Apple-style Liquid Glass Suggestion Cards */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-left">
                            {defaultQuestions.slice(0, 4).map(card => {
                              const Icon = card.icon;
                              return (
                                <button
                                  key={card.id}
                                  onClick={() => askQuestion(card.prompt)}
                                  className={`p-4 rounded-3xl text-left transition-all duration-200 flex flex-col justify-between space-y-2.5 ${
                                    isDark ? 'liquid-glass-interactive' : 'liquid-glass-light-interactive'
                                  }`}
                                >
                                  <div className="flex items-center space-x-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center">
                                      <Icon className="w-4 h-4 text-emerald-400" />
                                    </div>
                                    <span className="font-semibold text-xs tracking-tight">{card.title}</span>
                                  </div>
                                  <div className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                    {card.description}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        /* Normal Conversation Message Flow */
                        chatMessages.map((m, idx) => (
                          <div
                            key={idx}
                            className={`flex items-start gap-3.5 ${
                              m.role === 'user' ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            {m.role === 'assistant' && (
                              <div className="w-8 h-8 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-black shrink-0 mt-0.5 shadow-[0_4px_12px_rgba(52,211,153,0.3)]">
                                <Bot className="w-4 h-4 text-[#05070A]" />
                              </div>
                            )}

                            <div
                              className={`leading-relaxed text-xs md:text-sm ${
                                m.role === 'user'
                                  ? isDark
                                    ? 'liquid-glass-pill rounded-[24px] rounded-tr-md px-5 py-3 max-w-xl text-white'
                                    : 'liquid-glass-light-pill rounded-[24px] rounded-tr-md px-5 py-3 max-w-xl text-slate-900'
                                  : 'flex-1 max-w-3xl'
                              }`}
                            >
                              {/* Assistant Reasoning Accordion */}
                              {m.thoughts && m.thoughts.length > 0 && (
                                <details className="mb-3.5 border-b border-white/10 pb-2.5 text-xs group">
                                  <summary className={`cursor-pointer font-mono flex items-center space-x-2 select-none ${
                                    isDark ? 'text-slate-400 hover:text-emerald-300' : 'text-slate-500 hover:text-emerald-600'
                                  }`}>
                                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Thought for {m.thoughts.length} steps</span>
                                    <ChevronRight className="w-3.5 h-3.5 transition-transform group-open:rotate-90 ml-auto" />
                                  </summary>
                                  <div className={`mt-2.5 pl-3 border-l space-y-1.5 font-mono text-[11px] ${
                                    isDark ? 'border-emerald-400/40 text-slate-300' : 'border-emerald-500 text-slate-600'
                                  }`}>
                                    {m.thoughts.map((t, i) => (
                                      <div key={i} className="flex items-center space-x-2">
                                        <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                                        <span>{t}</span>
                                      </div>
                                    ))}
                                  </div>
                                </details>
                              )}

                              {m.role === 'assistant' ? (
                                <MarkdownViewer content={m.text} isDark={isDark} />
                              ) : (
                                <div>{m.text}</div>
                              )}

                              {/* Referenced Files Pill List */}
                              {m.files && m.files.length > 0 && (
                                <div className={`mt-3.5 pt-3 border-t flex flex-wrap items-center gap-1.5 ${
                                  isDark ? 'border-white/10' : 'border-black/10'
                                }`}>
                                  <span className="text-[10px] text-slate-400 font-mono">Referenced:</span>
                                  {m.files.map((f, i) => (
                                    <button
                                      key={i}
                                      onClick={() => {
                                        setActiveTab('explorer');
                                        const findNode = (nodes: any[]): any => {
                                          for (const n of nodes) {
                                            if (n.path === f) return n;
                                            if (n.children) {
                                              const res = findNode(n.children);
                                              if (res) return res;
                                            }
                                          }
                                          return null;
                                        };
                                        const target = findNode(analysis?.fileTree || []);
                                        if (target) handleSelectFile(target);
                                      }}
                                      className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full transition-all duration-200 border ${
                                        isDark
                                          ? 'bg-white/[0.05] hover:bg-emerald-400/20 text-slate-300 hover:text-emerald-300 border-white/10'
                                          : 'bg-black/[0.04] hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border-black/10'
                                      }`}
                                    >
                                      {f}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {/* Message Footer: Engine & IST Timestamp */}
                              <div className={`mt-2 text-[10px] font-mono flex items-center space-x-2 ${
                                isDark ? 'text-slate-500' : 'text-slate-400'
                              } ${m.role === 'user' ? 'justify-end text-slate-400' : 'justify-start'}`}>
                                {m.role === 'assistant' && (
                                  <>
                                    <span>{m.engine || (geminiActive ? 'Gemini 3.5 Flash' : 'Gitly AI Engine')}</span>
                                    <span>•</span>
                                  </>
                                )}
                                <span>{formatToIST(m.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}

                      {/* Assistant Typing Bubble */}
                      {chatLoading && (
                        <div className="flex items-start gap-3.5 justify-start">
                          <div className="w-8 h-8 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-black shrink-0 mt-0.5 shadow-[0_4px_12px_rgba(52,211,153,0.3)]">
                            <Bot className="w-4 h-4 text-[#05070A]" />
                          </div>
                          <div className={`p-4 rounded-3xl flex items-center space-x-3 text-xs font-mono ${
                            isDark ? 'liquid-glass text-slate-200' : 'liquid-glass-light text-slate-700'
                          }`}>
                            <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                            <span>Gitly AI is analyzing repository logic...</span>
                          </div>
                        </div>
                      )}

                      <div ref={chatEndRef} className="h-6" />
                    </div>
                  </div>

                  {/* Floating Liquid Glass Bottom Prompt Dock */}
                  <div className="p-4 relative z-20">
                    <form
                      onSubmit={handleSendChat}
                      className={`max-w-3xl mx-auto rounded-full p-2 pl-4 flex items-center gap-2 transition-all duration-300 ${
                        isDark ? 'liquid-glass-pill hover:border-white/25' : 'liquid-glass-light-pill'
                      }`}
                    >
                      <input
                        type="text"
                        value={chatQuestion}
                        onChange={e => setChatQuestion(e.target.value)}
                        placeholder={`Message Gitly AI about ${analysis.repositoryName}...`}
                        className={`flex-1 bg-transparent px-2 py-1.5 text-xs md:text-sm focus:outline-none ${
                          isDark ? 'text-white placeholder-slate-500' : 'text-slate-900 placeholder-slate-400'
                        }`}
                      />

                      <button
                        type="submit"
                        disabled={chatLoading || !chatQuestion.trim()}
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 active:scale-90 ${
                          chatQuestion.trim() && !chatLoading
                            ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-black shadow-[0_4px_16px_rgba(52,211,153,0.4)] hover:brightness-105'
                            : isDark
                            ? 'bg-white/5 text-slate-600 cursor-not-allowed'
                            : 'bg-black/5 text-slate-400 cursor-not-allowed'
                        }`}
                        title="Send Message"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                    </form>

                    <div className="text-center mt-2">
                      <span className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        Gitly AI Copilot • Press Enter to send
                      </span>
                    </div>
                  </div>
                </main>
              </div>
            )}

            {/* ------------------------------------------------------------------- */}
            {/* TAB 2: ARCHITECTURE TOPOLOGY TAB                                    */}
            {/* ------------------------------------------------------------------- */}
            {activeTab === 'architecture' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <div className="space-y-6 max-w-5xl mx-auto">
                  <MermaidChart
                    chart={analysis.architecture?.mermaidChart || analysis.architecture?.mermaidDiagram || ''}
                    title={`${analysis.repositoryName} — Architecture Topology`}
                    isDark={isDark}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className={`p-6 rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <h3 className={`text-sm font-semibold mb-2.5 flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <Share2 className="w-4 h-4 text-emerald-400" />
                        <span>Architecture Overview</span>
                      </h3>
                      <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {stripHtml(analysis.architecture?.explanation || '')}
                      </p>
                    </div>

                    <div className={`p-6 rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <h3 className={`text-sm font-semibold mb-3.5 flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <Layers className="w-4 h-4 text-emerald-400" />
                        <span>Architectural Layers ({analysis.architecture?.layers?.length || 0})</span>
                      </h3>
                      <div className="space-y-2">
                        {(analysis.architecture?.layers || []).map((layer: any, idx: number) => (
                          <div key={idx} className={`p-3 rounded-2xl border text-xs ${
                            isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white/60 border-black/5'
                          }`}>
                            <div className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{layer.name}</div>
                            <div className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{layer.responsibility}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------------- */}
            {/* TAB 3: DATA MODELS & PERSISTENCE TAB                                */}
            {/* ------------------------------------------------------------------- */}
            {activeTab === 'database' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <div className="space-y-6 max-w-5xl mx-auto">
                  <div className={`p-6 sm:p-8 rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                    <h3 className={`font-bold text-sm mb-2.5 flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      <Database className="w-4 h-4 text-emerald-400" />
                      <span>Persistence & Data Flow</span>
                    </h3>
                    <div className={`text-xs leading-relaxed mb-4 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {analysis.databaseInfo?.dataFlowSummary}
                    </div>

                    {analysis.databaseInfo?.mermaidErDiagram && (
                      <div className="my-5">
                        <MermaidChart
                          chart={analysis.databaseInfo.mermaidErDiagram}
                          title="Entity Models Relationship"
                          isDark={isDark}
                        />
                      </div>
                    )}

                    <div className={`text-xs font-semibold mb-2.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      Discovered Models & Tables:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(analysis.databaseInfo?.detectedModels || []).map((m: string, idx: number) => (
                        <span key={idx} className={`px-3 py-1.5 rounded-full text-xs font-mono border ${
                          isDark
                            ? 'bg-emerald-400/10 text-emerald-300 border-emerald-400/25'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------------- */}
            {/* TAB 4: REPOSITORY FILES EXPLORER TAB                                */}
            {/* ------------------------------------------------------------------- */}
            {activeTab === 'explorer' && (
              <div className="flex-1 p-4 sm:p-6 overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-[calc(100vh-140px)] max-w-6xl mx-auto">
                  {/* File Tree Left Glass Pane */}
                  <div className={`md:col-span-5 p-4 rounded-3xl flex flex-col overflow-hidden ${
                    isDark ? 'liquid-glass' : 'liquid-glass-light'
                  }`}>
                    <div className="flex items-center justify-between mb-3 shrink-0">
                      <div className={`text-xs font-semibold uppercase tracking-wider font-mono ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}>
                        File Tree ({analysis.totalFiles} files)
                      </div>
                      <span className="text-[10px] font-mono text-emerald-400 font-semibold px-2.5 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-400/20">
                        {analysis.branch || 'main'}
                      </span>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
                      {(analysis.fileTree || []).map((node: any, idx: number) => (
                        <FileTreeItem
                          key={idx}
                          node={node}
                          onSelect={handleSelectFile}
                          selectedPath={selectedFileNode?.path}
                          isDark={isDark}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Code Viewer Right Glass Pane */}
                  <div className={`md:col-span-7 p-5 rounded-3xl flex flex-col overflow-hidden ${
                    isDark ? 'liquid-glass' : 'liquid-glass-light'
                  }`}>
                    {selectedFileNode ? (
                      <>
                        <div className={`flex items-center justify-between pb-3.5 mb-3.5 border-b shrink-0 ${
                          isDark ? 'border-white/10' : 'border-black/10'
                        }`}>
                          <div className="flex items-center space-x-2 truncate mr-2">
                            {selectedFileNode.type === 'DIRECTORY' ? (
                              <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                            ) : (
                              <FileCode className="w-4 h-4 text-emerald-400 shrink-0" />
                            )}
                            <span className={`font-mono text-xs font-semibold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                              {selectedFileNode.path}
                            </span>
                          </div>

                          <div className="flex items-center space-x-2 shrink-0">
                            {selectedFileNode.language && (
                              <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full ${
                                isDark ? 'bg-white/10 text-slate-300' : 'bg-black/5 text-slate-700'
                              }`}>
                                {selectedFileNode.language}
                              </span>
                            )}
                            {selectedFileNode.sizeBytes > 0 && (
                              <span className="text-[10px] font-mono text-slate-400">
                                {formatBytes(selectedFileNode.sizeBytes)}
                              </span>
                            )}
                            {selectedFileNode.type === 'FILE' && (
                              <button
                                onClick={() => {
                                  setActiveTab('chat');
                                  askQuestion(`Explain the functions, architectural role, and implementation logic of ${selectedFileNode.path}`);
                                }}
                                className={`px-3 py-1 rounded-full text-[11px] font-mono flex items-center space-x-1.5 border transition-all duration-200 font-medium active:scale-95 ${
                                  isDark
                                    ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20 shadow-[0_0_12px_rgba(52,211,153,0.15)]'
                                    : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                                title={`Ask Gitly AI to explain ${selectedFileNode.path}`}
                              >
                                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Ask AI</span>
                              </button>
                            )}
                            {selectedFileContent !== null && (
                              <button
                                onClick={handleCopyFileContent}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-mono flex items-center space-x-1 border transition-all duration-200 active:scale-95 ${
                                  isDark ? 'border-white/10 hover:bg-white/10 text-slate-300' : 'border-black/10 hover:bg-black/5 text-slate-700'
                                }`}
                                title="Copy file content"
                              >
                                {copiedFile ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                    <span className="text-emerald-400 font-medium">Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* File Body Content */}
                        {fileLoading ? (
                          <div className="flex-1 flex flex-col items-center justify-center space-y-2 text-xs font-mono text-slate-400">
                            <RefreshCw className="w-5 h-5 animate-spin text-emerald-400" />
                            <span>Loading file content from repository...</span>
                          </div>
                        ) : fileError ? (
                          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 font-mono">
                            <AlertCircle className="w-6 h-6 text-rose-400" />
                            <div className="text-xs text-rose-400">{fileError}</div>
                            <button
                              onClick={() => handleSelectFile(selectedFileNode)}
                              className="text-xs text-emerald-400 hover:underline flex items-center space-x-1"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Retry loading</span>
                            </button>
                          </div>
                        ) : selectedFileNode.type === 'DIRECTORY' ? (
                          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2 font-mono text-slate-400">
                            <Folder className="w-10 h-10 text-amber-400 opacity-60" />
                            <div className="text-xs font-medium text-slate-200">{selectedFileNode.name}</div>
                            <div className="text-[11px] text-slate-500">
                              Directory contains {selectedFileNode.children?.length || 0} items. Select any file from the tree to view its source code.
                            </div>
                          </div>
                        ) : selectedFileContent !== null ? (
                          <div className={`flex-1 overflow-auto p-4 rounded-2xl font-mono text-xs leading-relaxed border ${
                            isDark
                              ? 'bg-black/40 border-white/5 text-slate-200 selection:bg-emerald-500/30'
                              : 'bg-slate-900 border-slate-700 text-slate-100 selection:bg-emerald-500/40'
                          }`}>
                            <pre className="whitespace-pre">{selectedFileContent}</pre>
                          </div>
                        ) : (
                          <div className="flex-1 flex items-center justify-center text-xs text-slate-500 font-mono">
                            Select a file from the tree to inspect its source code.
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex-1 flex items-center justify-center text-xs text-slate-500 font-mono">
                        Select a file from the tree to inspect its source code.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------------- */}
            {/* TAB 5: OVERVIEW TAB                                                 */}
            {/* ------------------------------------------------------------------- */}
            {activeTab === 'overview' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <div className="space-y-6 max-w-5xl mx-auto">
                  <div className={`p-6 sm:p-8 rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                    <div className="flex items-center justify-between mb-3.5">
                      <span className="text-xs font-mono text-emerald-400 font-semibold px-2.5 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-400/25">
                        {analysis.overview?.applicationType || 'Application'}
                      </span>
                      <a
                        href={analysis.repositoryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`text-xs font-mono flex items-center space-x-1.5 transition ${
                          isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        <span>GitHub</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <h2 className={`text-2xl font-bold mb-3 tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {analysis.repositoryName}
                    </h2>
                    <div className="text-xs leading-relaxed mb-4">
                      <MarkdownViewer content={analysis.overview?.purpose || ''} isDark={isDark} />
                    </div>
                    {analysis.overview?.businessFunctionality && (
                      <div className={`p-4 rounded-2xl border text-xs leading-relaxed ${
                        isDark ? 'bg-white/[0.04] border-white/10 text-slate-300' : 'bg-white/60 border-black/5 text-slate-700'
                      }`}>
                        {stripHtml(analysis.overview.businessFunctionality)}
                      </div>
                    )}
                  </div>

                  {/* 3 Modular Apple-style Glass Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className={`p-6 rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <div className={`text-xs font-semibold mb-3.5 flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <Code className="w-4 h-4 text-emerald-400" />
                        <span>Languages</span>
                      </div>
                      <div className="space-y-2.5">
                        {Object.entries(analysis.languageDistribution || {}).map(([lang, count]: any) => (
                          <div key={lang} className="flex items-center justify-between text-xs font-mono">
                            <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{lang}</span>
                            <span className="text-slate-400 text-[11px]">{count} files</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className={`p-6 rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <div className={`text-xs font-semibold mb-3.5 flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <Cpu className="w-4 h-4 text-emerald-400" />
                        <span>Frameworks</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(analysis.detectedFrameworks || []).map((f: string) => (
                          <span key={f} className={`px-2.5 py-1 rounded-full text-xs font-mono border ${
                            isDark
                              ? 'bg-emerald-400/10 text-emerald-300 border-emerald-400/25'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}>
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className={`p-6 rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <div className={`text-xs font-semibold mb-3.5 flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <Database className="w-4 h-4 text-emerald-400" />
                        <span>Database & Models</span>
                      </div>
                      <div className={`text-xs font-mono ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {analysis.databaseInfo?.databaseTechnology || 'Standard Persistence'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-2">
                        {analysis.databaseInfo?.detectedModels?.length || 0} models detected
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
