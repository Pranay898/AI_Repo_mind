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
  Maximize2,
  Copy,
  Check,
  Bot,
  KeyRound,
  Layers,
  Code,
  Sparkles,
  ArrowUp,
  ArrowLeft,
  PanelLeft,
  PanelLeftClose,
  Plus,
  MessageSquare,
  GitBranch,
  Menu,
  X
} from 'lucide-react';
import { sanitizeMermaid } from './lib/mermaidSanitizer';

function configureMermaidTheme(isDark: boolean) {
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    securityLevel: 'loose',
    suppressErrorRendering: true,
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
    themeVariables: isDark
      ? {
          darkMode: true,
          background: 'transparent',
          primaryColor: '#2B2125',
          primaryTextColor: '#F5EFF1',
          primaryBorderColor: '#A77D87',
          secondaryColor: '#231D20',
          secondaryTextColor: '#EAE2E5',
          secondaryBorderColor: '#7D656D',
          tertiaryColor: '#1D181B',
          tertiaryTextColor: '#EAE2E5',
          tertiaryBorderColor: '#3A3035',
          lineColor: '#A77D87',
          textColor: '#EAE2E5',
          mainBkg: '#2B2125',
          nodeBorder: '#A77D87',
          clusterBkg: '#1D181B',
          clusterBorder: '#3A3035',
          titleColor: '#F5EFF1',
          edgeLabelBackground: '#231D20',
          attributeBackgroundColorOdd: '#241E21',
          attributeBackgroundColorEven: '#1E191C',
        }
      : {
          darkMode: false,
          background: 'transparent',
          primaryColor: '#F6EEF0',
          primaryTextColor: '#30282C',
          primaryBorderColor: '#895C68',
          secondaryColor: '#F0ECEE',
          secondaryTextColor: '#30282C',
          secondaryBorderColor: '#A77D87',
          tertiaryColor: '#FFFFFF',
          tertiaryTextColor: '#30282C',
          tertiaryBorderColor: '#E9E1E4',
          lineColor: '#895C68',
          textColor: '#30282C',
          mainBkg: '#FFFFFF',
          nodeBorder: '#895C68',
          clusterBkg: '#F7F5F5',
          clusterBorder: '#DFD4D8',
          titleColor: '#30282C',
          edgeLabelBackground: '#FFFFFF',
          attributeBackgroundColorOdd: '#FFFFFF',
          attributeBackgroundColorEven: '#F7F5F5',
        },
  });
}

configureMermaidTheme(false);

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
          className={`px-1.5 py-0.5 mx-0.5 rounded-md text-[11px] font-mono font-medium border break-all sm:break-normal ${
            isDark
              ? 'bg-white/[0.07] text-[#D7B4BE] border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
              : 'bg-[#F6EEF0] text-[#895C68] border-[#E9E1E4]'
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
          <strong key={`b-${keyIndex++}`} className={`font-semibold ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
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
            <em key={`i-${keyIndex++}`} className={`italic ${isDark ? 'text-[#C8BFC3]' : 'text-[#71666B]'}`}>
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
 * Interactive Mermaid Architecture & Data Model Diagram Viewer with Liquid Glass viewport,
 * pre-render grammar validation, fit-to-screen / pan controls, and Soft Burgundy theming.
 */
function MermaidChart({ chart, title, isDark = false }: { chart?: string; title?: string; isDark?: boolean }) {
  const [svgContent, setSvgContent] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [fitToScreen, setFitToScreen] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [showRaw, setShowRaw] = useState<boolean>(false);

  useEffect(() => {
    let isCancelled = false;
    const seq = ++mermaidSeq;

    const cleanupTempElement = (elId: string) => {
      const orphan = document.getElementById(elId) || document.getElementById(`d${elId}`);
      if (orphan && orphan.parentNode) {
        orphan.parentNode.removeChild(orphan);
      }
    };

    const renderDiagram = async () => {
      const raw = (chart || '').trim();
      if (!raw) {
        if (!isCancelled) {
          setSvgContent('');
          setRenderError(null);
        }
        return;
      }

      configureMermaidTheme(isDark);
      setRenderError(null);

      const sanitized = sanitizeMermaid(raw, isDark);
      const id = 'mmd_' + seq + '_' + Math.random().toString(36).substring(2, 8);

      try {
        await mermaid.parse(sanitized);
        const { svg } = await mermaid.render(id, sanitized);
        if (!isCancelled) {
          setSvgContent(svg);
          setRenderError(null);
        }
      } catch (err: any) {
        cleanupTempElement(id);
        const fallbackId = 'mmd_fb_' + seq + '_' + Math.random().toString(36).substring(2, 8);
        try {
          const strippedStyling = sanitized
            .replace(/^\s*(?:classDef|style|linkStyle)\b.*$/gm, '')
            .replace(/:::[a-zA-Z0-9_-]+/g, '')
            .trim();
          await mermaid.parse(strippedStyling);
          const { svg: fbSvg } = await mermaid.render(fallbackId, strippedStyling);
          if (!isCancelled) {
            setSvgContent(fbSvg);
            setRenderError(null);
          }
        } catch (e2: any) {
          cleanupTempElement(fallbackId);
          if (!isCancelled) {
            const rawMsg = String(err?.message || e2?.message || 'Diagram syntax could not be validated.');
            const conciseMsg = rawMsg.split('\n').slice(0, 2).join(' — ');
            setRenderError(conciseMsg);
            setSvgContent('');
          }
        }
      }
    };

    renderDiagram();

    return () => {
      isCancelled = true;
    };
  }, [chart, isDark]);

  const handleCopy = () => {
    if (!chart) return;
    navigator.clipboard.writeText(sanitizeMermaid(chart, isDark) || chart);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFit = () => {
    setFitToScreen(true);
    setZoom(1);
  };

  const handleZoomIn = () => {
    setFitToScreen(false);
    setZoom(z => Math.min(2.5, +(z + 0.2).toFixed(2)));
  };

  const handleZoomOut = () => {
    setZoom(z => Math.max(0.5, +(z - 0.2).toFixed(2)));
  };

  return (
    <div className={`rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-300 max-w-full ${
      isDark ? 'liquid-glass' : 'liquid-glass-light'
    }`}>
      {/* Liquid Glass Header Bar */}
      <div className={`px-3.5 sm:px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
        isDark ? 'border-white/10 bg-white/[0.03]' : 'border-[#E9E1E4] bg-white/60'
      }`}>
        <div className="flex items-center space-x-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#895C68] shrink-0" />
          <span className={`text-xs font-medium tracking-tight truncate ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
            {title || 'Repository Architecture Topology'}
          </span>
        </div>

        {/* Floating Glass Zoom & Pan Pill Controls */}
        <div className={`flex items-center space-x-0.5 sm:space-x-1 px-1.5 py-1 rounded-full border shrink-0 ${
          isDark
            ? 'bg-white/[0.06] border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
            : 'bg-white/85 border-[#E9E1E4] shadow-[0_2px_8px_rgba(48,40,44,0.04),inset_0_1px_0_rgba(255,255,255,0.95)]'
        }`}>
          <button
            onClick={handleZoomOut}
            className={`p-1.5 rounded-full transition-transform active:scale-90 min-w-[32px] min-h-[32px] flex items-center justify-center ${
              isDark ? 'hover:bg-white/10 text-[#C8BFC3] hover:text-white' : 'hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
            }`}
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className={`text-[11px] font-mono px-1.5 font-medium ${isDark ? 'text-[#C8BFC3]' : 'text-[#71666B]'}`}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            className={`p-1.5 rounded-full transition-transform active:scale-90 min-w-[32px] min-h-[32px] flex items-center justify-center ${
              isDark ? 'hover:bg-white/10 text-[#C8BFC3] hover:text-white' : 'hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
            }`}
            title="Zoom In & Pan"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className={`w-[1px] h-3.5 mx-0.5 ${isDark ? 'bg-white/10' : 'bg-[#E9E1E4]'}`} />
          <button
            onClick={handleFit}
            className={`px-2 py-1 rounded-full text-[10px] font-medium transition flex items-center space-x-1 min-h-[28px] ${
              fitToScreen && zoom === 1
                ? isDark
                  ? 'bg-[#895C68]/30 text-[#F5EFF1]'
                  : 'bg-[#F0E6E9] text-[#895C68]'
                : isDark
                ? 'hover:bg-white/10 text-[#C8BFC3] hover:text-white'
                : 'hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
            }`}
            title="Fit Diagram to Screen"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Fit</span>
          </button>
          <button
            onClick={() => {
              setFitToScreen(false);
              setZoom(1);
            }}
            className={`hidden sm:inline-flex px-2 py-1 rounded-full text-[10px] font-medium transition min-h-[28px] items-center ${
              !fitToScreen && zoom === 1
                ? isDark
                  ? 'bg-[#895C68]/30 text-[#F5EFF1]'
                  : 'bg-[#F0E6E9] text-[#895C68]'
                : isDark
                ? 'hover:bg-white/10 text-[#C8BFC3] hover:text-white'
                : 'hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
            }`}
            title="1:1 Pan Mode"
          >
            1:1
          </button>
          <button
            onClick={handleCopy}
            className={`p-1.5 rounded-full transition-transform active:scale-90 min-w-[32px] min-h-[32px] flex items-center justify-center ${
              isDark ? 'hover:bg-white/10 text-[#C8BFC3] hover:text-white' : 'hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
            }`}
            title="Copy Mermaid Source"
            aria-label="Copy Mermaid Source"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#895C68]" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Canvas with Subtle Dot Grid & Horizontal/Vertical Panning */}
      <div className={`p-4 sm:p-8 overflow-auto touch-pan-x touch-pan-y touch-scroll flex items-start justify-start sm:justify-center min-h-[280px] sm:min-h-[400px] max-h-[64dvh] transition-all relative ${
        isDark ? 'canvas-grid-dark bg-[#141113]/60' : 'canvas-grid-light bg-[#F7F5F5]/65'
      }`}>
        {svgContent ? (
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              transition: 'transform 0.22s cubic-bezier(0.2,0.8,0.2,1)'
            }}
            className={`${
              fitToScreen && zoom === 1
                ? 'w-full flex justify-center [&>svg]:max-w-full [&>svg]:h-auto'
                : 'min-w-fit flex justify-start sm:justify-center [&>svg]:max-w-none'
            } relative z-10`}
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        ) : renderError ? (
          <div className={`max-w-md mx-auto text-center p-5 sm:p-6 rounded-2xl border space-y-3 relative z-10 ${
            isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white/85 border-[#E9E1E4]'
          }`}>
            <div className="w-9 h-9 rounded-xl bg-[#F6EEF0] border border-[#E9E1E4] flex items-center justify-center mx-auto">
              <AlertCircle className="w-4 h-4 text-[#895C68]" />
            </div>
            <div className={`text-xs font-medium ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
              Diagram syntax could not be rendered automatically
            </div>
            <div className={`text-[11px] font-mono leading-relaxed break-words ${isDark ? 'text-[#A89EA3]' : 'text-[#71666B]'}`}>
              {renderError}
            </div>
            <button
              onClick={() => setShowRaw(!showRaw)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-medium border transition ${
                isDark
                  ? 'border-white/15 hover:bg-white/10 text-[#E5DCE0]'
                  : 'border-[#E9E1E4] bg-[#FFFFFF] hover:bg-[#F3ECEF] text-[#30282C]'
              }`}
            >
              {showRaw ? 'Hide Diagram Source' : 'Inspect Mermaid Source'}
            </button>
          </div>
        ) : (
          <div className={`flex items-center space-x-2.5 text-xs font-mono relative z-10 mx-auto my-auto ${
            isDark ? 'text-[#A89EA3]' : 'text-[#71666B]'
          }`}>
            <RefreshCw className="w-4 h-4 animate-spin text-[#895C68]" />
            <span>Rendering architecture topology...</span>
          </div>
        )}
      </div>

      {/* Helpful mobile pan hint */}
      {svgContent && (
        <div className={`px-4 py-1.5 border-t text-[10px] font-mono flex items-center justify-between sm:hidden ${
          isDark ? 'border-white/5 text-[#998D92] bg-white/[0.02]' : 'border-[#E9E1E4] text-[#998D92] bg-white/40'
        }`}>
          <span>Tap + or 1:1 to pan diagram</span>
          <span>{fitToScreen && zoom === 1 ? 'Fit View' : `${Math.round(zoom * 100)}%`}</span>
        </div>
      )}

      {showRaw && (
        <div className={`p-4 sm:p-5 border-t font-mono text-xs overflow-x-auto ${
          isDark ? 'bg-black/40 border-white/10 text-[#E5DCE0]' : 'bg-[#F0ECEE]/70 border-[#E9E1E4] text-[#30282C]'
        }`}>
          <div className="flex justify-between items-center mb-2">
            <span className="font-semibold text-[#895C68]">Mermaid Source:</span>
            <button
              onClick={() => setShowRaw(false)}
              className={`text-[11px] underline ${isDark ? 'text-[#A89EA3] hover:text-white' : 'text-[#71666B] hover:text-[#30282C]'}`}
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
 * Parses markdown prose lines into paragraphs, headings, lists, blockquotes, and responsive tables.
 */
function renderMarkdownProse(block: string, blockIdx: number, isDark: boolean) {
  const lines = block.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    // Detect Markdown Table (header row + separator row starting with |)
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|?$/.test(lines[i + 1].trim())
    ) {
      const parseRow = (row: string) =>
        row
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map(cell => cell.trim());

      const headers = parseRow(trimmed);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i].trim()));
        i++;
      }

      elements.push(
        <div
          key={`tbl-${blockIdx}-${i}`}
          className={`my-3.5 max-w-full overflow-x-auto touch-scroll rounded-2xl border ${
            isDark ? 'border-white/10 bg-white/[0.02]' : 'border-[#E9E1E4] bg-white/80'
          }`}
        >
          <table className="w-full min-w-[420px] text-left border-collapse text-xs">
            <thead>
              <tr className={isDark ? 'bg-white/[0.04] border-b border-white/10' : 'bg-[#F0ECEE]/70 border-b border-[#E9E1E4]'}>
                {headers.map((h, hi) => (
                  <th
                    key={hi}
                    className={`px-3.5 py-2.5 font-semibold text-[11px] uppercase tracking-wider ${
                      isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'
                    }`}
                  >
                    {renderInlineText(h, isDark)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/5' : 'divide-[#E9E1E4]'}`}>
              {rows.map((r, ri) => (
                <tr key={ri} className={isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F3ECEF]/50'}>
                  {headers.map((_, ci) => (
                    <td
                      key={ci}
                      className={`px-3.5 py-2.5 align-top leading-relaxed ${
                        isDark ? 'text-[#D4CBD0]' : 'text-[#30282C]/90'
                      }`}
                    >
                      {renderInlineText(r[ci] || '', isDark)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Editorial Headings
    const headMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headMatch) {
      const level = headMatch[1].length;
      const titleText = headMatch[2].replace(/[#*`]/g, '').trim();
      elements.push(
        <div key={`h-${blockIdx}-${i}`} className="pt-2 pb-0.5">
          <div
            className={
              level === 1
                ? `font-serif text-base sm:text-lg font-medium ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'} border-b ${isDark ? 'border-white/10' : 'border-[#E9E1E4]'} pb-1.5`
                : level === 2
                ? `font-serif text-[15px] sm:text-base font-medium ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`
                : `font-sans text-[13px] sm:text-xs font-semibold tracking-tight ${isDark ? 'text-[#EAE2E5]' : 'text-[#30282C]'}`
            }
          >
            {titleText}
          </div>
        </div>
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteText = trimmed.replace(/^>\s*/, '');
      elements.push(
        <div
          key={`q-${blockIdx}-${i}`}
          className={`pl-3.5 py-1.5 border-l-2 rounded-r-xl text-[13px] sm:text-xs italic break-words ${
            isDark ? 'border-[#A77D87] text-[#C8BFC3] bg-white/[0.02]' : 'border-[#895C68] text-[#71666B] bg-[#F6EEF0]/60'
          }`}
        >
          {renderInlineText(quoteText, isDark)}
        </div>
      );
      i++;
      continue;
    }

    // Bullet List
    const bulletMatch = trimmed.match(/^([-*•])\s+(.+)$/);
    if (bulletMatch) {
      elements.push(
        <div key={`ul-${blockIdx}-${i}`} className="flex items-start space-x-2.5 pl-0.5 sm:pl-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#A77D87] mt-2 sm:mt-1.5 shrink-0" />
          <div className={`text-[13px] sm:text-xs leading-[1.65] flex-1 min-w-0 break-words ${isDark ? 'text-[#D4CBD0]' : 'text-[#30282C]/90'}`}>
            {renderInlineText(bulletMatch[2], isDark)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    // Numbered List
    const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (numMatch) {
      elements.push(
        <div key={`ol-${blockIdx}-${i}`} className="flex items-start space-x-2.5 pl-0.5 sm:pl-1">
          <span
            className={`w-4 h-4 rounded-full text-[10px] font-mono font-semibold flex items-center justify-center shrink-0 mt-1 sm:mt-0.5 border ${
              isDark ? 'bg-white/10 text-[#D7B4BE] border-white/10' : 'bg-[#F6EEF0] text-[#895C68] border-[#E9E1E4]'
            }`}
          >
            {numMatch[1]}
          </span>
          <div className={`text-[13px] sm:text-xs leading-[1.65] flex-1 min-w-0 break-words ${isDark ? 'text-[#D4CBD0]' : 'text-[#30282C]/90'}`}>
            {renderInlineText(numMatch[2], isDark)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    // Standard Paragraph
    elements.push(
      <p key={`p-${blockIdx}-${i}`} className={`text-[13px] sm:text-xs leading-[1.65] break-words ${isDark ? 'text-[#D4CBD0]' : 'text-[#30282C]/90'}`}>
        {renderInlineText(trimmed, isDark)}
      </p>
    );
    i++;
  }

  return <div key={blockIdx} className="space-y-2.5 min-w-0 max-w-full">{elements}</div>;
}

/**
 * Markdown & Code Block Viewer with Claude-inspired editorial headings, responsive tables,
 * and Liquid Glass code blocks.
 */
function MarkdownViewer({ content, isDark = false }: { content: string; isDark?: boolean }) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!content) return null;

  const blocks = content.split(/(```[\s\S]*?```)/g);

  const handleCopy = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-3.5 min-w-0 max-w-full">
      {blocks.map((block, blockIdx) => {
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
              <div key={blockIdx} className="my-4 max-w-full">
                <MermaidChart chart={codeString} title="Gitly AI Generated Diagram" isDark={isDark} />
              </div>
            );
          }

          return (
            <div
              key={blockIdx}
              className={`rounded-2xl overflow-hidden my-3.5 font-mono text-xs border max-w-full ${
                isDark
                  ? 'bg-[#131012]/90 border-white/10 shadow-[0_14px_30px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.10)] text-[#EAE2E5]'
                  : 'bg-[#FFFFFF]/90 border-[#E9E1E4] shadow-[0_8px_24px_-8px_rgba(48,40,44,0.06),inset_0_1px_0_rgba(255,255,255,0.95)] text-[#30282C]'
              }`}
            >
              <div
                className={`px-3.5 sm:px-4 py-2 border-b flex items-center justify-between text-[11px] ${
                  isDark ? 'border-white/10 bg-white/[0.03] text-[#A89EA3]' : 'border-[#E9E1E4] bg-[#F0ECEE]/65 text-[#71666B]'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <Code className="w-3.5 h-3.5 text-[#998D92]" />
                  <span className="font-semibold uppercase tracking-wider text-[10px]">{language}</span>
                </div>
                <button
                  onClick={() => handleCopy(codeString, blockIdx)}
                  className={`px-2.5 py-1 rounded-full text-[11px] flex items-center space-x-1.5 border transition active:scale-95 min-h-[28px] ${
                    isDark
                      ? 'border-white/10 hover:bg-white/10 text-[#C8BFC3]'
                      : 'border-[#E9E1E4] bg-white/80 hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
                  }`}
                >
                  {copiedIndex === blockIdx ? (
                    <>
                      <Check className="w-3 h-3 text-[#895C68]" />
                      <span className="text-[#895C68] font-medium">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 sm:p-4 overflow-x-auto touch-scroll text-[11.5px] sm:text-xs leading-relaxed selection:bg-[#895C68]/20">
                {codeString}
              </pre>
            </div>
          );
        }

        return renderMarkdownProse(block, blockIdx, isDark);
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
 * Apple Finder-style file tree item with Soft Burgundy selection state and comfortable tap targets.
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
        className={`flex items-center space-x-2 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono cursor-pointer transition select-none min-h-[38px] sm:min-h-[32px] ${
          isSelected
            ? isDark
              ? 'bg-[#895C68]/25 text-[#F5EFF1] font-medium border border-[#A77D87]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
              : 'bg-[#F0E6E9] text-[#895C68] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]'
            : isDark
            ? 'hover:bg-white/[0.06] text-[#C8BFC3]'
            : 'hover:bg-[#F3ECEF] text-[#30282C]'
        }`}
      >
        {isDir ? (
          <div className="flex items-center space-x-1 shrink-0">
            {open ? (
              <ChevronDown className="w-3.5 h-3.5 text-[#998D92]" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-[#998D92]" />
            )}
            <Folder className={`w-3.5 h-3.5 ${isSelected ? 'text-[#895C68]' : 'text-[#A77D87]'}`} />
          </div>
        ) : (
          <FileCode className={`w-3.5 h-3.5 ml-4 shrink-0 ${
            isSelected ? (isDark ? 'text-[#D7B4BE]' : 'text-[#895C68]') : 'text-[#998D92]'
          }`} />
        )}
        <span className="truncate min-w-0">{node.name}</span>
        {node.sizeBytes > 0 && (
          <span className="text-[10px] ml-auto shrink-0 text-[#998D92]">
            {formatBytes(node.sizeBytes)}
          </span>
        )}
      </div>

      {isDir && open && node.children && (
        <div className={`pl-3.5 sm:pl-4 ml-2.5 border-l space-y-0.5 mt-0.5 ${isDark ? 'border-white/10' : 'border-[#E9E1E4]'}`}>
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
  // Primary Light Mode experience by default
  const [isDark, setIsDark] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<any | null>(null);

  const [showKeyInput, setShowKeyInput] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [geminiActive, setGeminiActive] = useState(false);

  const [activeTab, setActiveTab] = useState<
    'chat' | 'architecture' | 'database' | 'explorer' | 'overview'
  >('chat');

  // Open sidebar by default on desktop (>= 1024px), closed drawer on mobile/tablet
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Mobile Explorer view switch ('tree' vs 'code')
  const [mobileExplorerPane, setMobileExplorerPane] = useState<'tree' | 'code'>('tree');

  // Mobile keyboard focus state so bottom nav tucks out of the way cleanly
  const [inputFocused, setInputFocused] = useState(false);

  const [selectedFileNode, setSelectedFileNode] = useState<any | null>(null);
  const [selectedFileContent, setSelectedFileContent] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [copiedFile, setCopiedFile] = useState(false);

  const [chatMessages, setChatMessages] = useState<
    Array<{
      role: 'user' | 'assistant';
      text: string;
      thoughts?: string[];
      files?: string[];
      engine?: string;
      createdAt?: string;
      latencyMs?: number;
      totalTokens?: number;
    }>
  >([]);
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [cacheClearing, setCacheClearing] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatTextareaRef = useRef<HTMLTextAreaElement>(null);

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

  // Auto-resize multiline chat input
  useEffect(() => {
    const el = chatTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [chatQuestion]);

  // Close drawer / modal on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (window.innerWidth < 1024 && sidebarOpen) setSidebarOpen(false);
        if (showKeyInput) setShowKeyInput(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen, showKeyInput]);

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

    // On mobile, switch straight to the code pane when a file is tapped
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMobileExplorerPane('code');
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
      setMobileExplorerPane('tree');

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
            text: `Welcome! I am **Gitly AI**, your codebase intelligence copilot for **${data.repositoryName}**.\n\n`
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
    const history = chatMessages.map(m => ({ role: m.role, text: m.text }));
    const assistantTime = new Date().toISOString();

    setChatMessages(prev => [
      ...prev,
      { role: 'user', text: userMsg, createdAt: userTime },
      { role: 'assistant', text: '', engine: geminiActive ? 'Streaming...' : 'Gitly AI Engine', createdAt: assistantTime }
    ]);
    setChatQuestion('');
    setChatLoading(true);

    const updateLastAssistant = (updater: (prevMsg: any) => any) => {
      setChatMessages(prev => {
        const next = [...prev];
        const lastIdx = next.length - 1;
        if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
          next[lastIdx] = updater(next[lastIdx]);
        }
        return next;
      });
    };

    try {
      const streamRes = await fetch(`${API_BASE}/api/v1/repositories/${analysis.repositoryId}/chat/stream`, {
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

      if (streamRes.ok && streamRes.body) {
        const reader = streamRes.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let currentEvent = 'message';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            if (line.startsWith('event:')) {
              currentEvent = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              const rawJson = line.slice(5).trim();
              if (!rawJson) continue;
              try {
                const payload = JSON.parse(rawJson);
                if (currentEvent === 'meta') {
                  updateLastAssistant(m => ({
                    ...m,
                    thoughts: payload.agentThoughts,
                    files: payload.referencedFiles
                  }));
                } else if (currentEvent === 'token' && payload.text) {
                  updateLastAssistant(m => ({
                    ...m,
                    text: (m.text || '') + payload.text
                  }));
                } else if (currentEvent === 'done') {
                  updateLastAssistant(m => ({
                    ...m,
                    text: payload.answer || m.text,
                    thoughts: payload.agentThoughts || m.thoughts,
                    files: payload.referencedFiles || m.files,
                    engine: payload.engine || m.engine,
                    latencyMs: payload.latencyMs,
                    totalTokens: payload.totalTokens,
                    createdAt: new Date().toISOString()
                  }));
                } else if (currentEvent === 'error') {
                  updateLastAssistant(m => ({
                    ...m,
                    text: 'Error: ' + (payload.message || 'Streaming failed.')
                  }));
                }
              } catch {}
            } else if (line === '') {
              currentEvent = 'message';
            }
          }
        }
        return;
      }

      // Fallback to standard JSON endpoint if SSE is unavailable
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
        updateLastAssistant(() => ({
          role: 'assistant',
          text: data.answer,
          thoughts: data.agentThoughts,
          files: data.referencedFiles,
          engine: data.engine,
          latencyMs: data.latencyMs,
          totalTokens: data.totalTokens,
          createdAt: new Date().toISOString()
        }));
      } else {
        updateLastAssistant(m => ({
          ...m,
          text: 'Error: ' + (data.message || `Server error (${res.status}). Verify backend is running.`)
        }));
      }
    } catch (err: any) {
      updateLastAssistant(m => ({
        ...m,
        text: 'Network connection failed. Please verify backend is running on port 8080.'
      }));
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

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (chatLoading || !chatQuestion.trim()) return;
    askQuestion(chatQuestion);
  };

  const handleResetToNewChat = () => {
    if (!analysis) return;
    setChatMessages([
      {
        role: 'assistant',
        text: `New conversation started for **${analysis.repositoryName}**. Ask me any question about the codebase, request diagrams, or select a topic to begin.`
      }
    ]);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const handleSwitchRepo = () => {
    setAnalysis(null);
    setRepoUrl('');
    setBranch('');
    setChatMessages([]);
    setError(null);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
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
    { id: 'chat', label: 'Copilot', shortLabel: 'Copilot', icon: Sparkles, count: null },
    { id: 'architecture', label: 'Architecture', shortLabel: 'Arch', icon: Share2, count: null },
    { id: 'database', label: 'Data Models', shortLabel: 'Models', icon: Database, count: analysis?.databaseInfo?.detectedModels?.length || null },
    { id: 'explorer', label: 'Files', shortLabel: 'Files', icon: FolderTree, count: analysis?.totalFiles || null },
    { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: Layers, count: null }
  ] as const;

  return (
    <div className={`min-h-[100dvh] flex flex-col font-sans transition-colors duration-300 relative selection:bg-[#895C68]/20 ${
      isDark ? 'bg-[#141113] text-[#F5EFF1]' : 'bg-[#F7F5F5] text-[#30282C]'
    }`}>
      {/* Subtle Ambient Light Diffusion */}
      <div
        className="absolute top-0 inset-x-0 h-[400px] pointer-events-none z-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 68% 55% at 50% -18%, rgba(137, 92, 104, 0.14), rgba(20, 17, 19, 0))'
            : 'radial-gradient(ellipse 68% 55% at 50% -18%, rgba(137, 92, 104, 0.065), rgba(247, 245, 245, 0))'
        }}
      />

      {/* Top Scroll Blur Shield for Floating Glass Header */}
      <div className={`fixed top-0 inset-x-0 h-16 sm:h-20 pointer-events-none z-30 backdrop-blur-[10px] ${
        isDark
          ? 'bg-gradient-to-b from-[#141113]/85 via-[#141113]/45 to-transparent'
          : 'bg-gradient-to-b from-[#F7F5F5]/88 via-[#F7F5F5]/45 to-transparent'
      }`} />

      {/* ========================================================================= */}
      {/* FLOATING LIQUID GLASS NAVIGATION BAR (ADAPTIVE DESKTOP / TABLET / MOBILE) */}
      {/* ========================================================================= */}
      <header className="sticky top-2.5 sm:top-3.5 mx-2.5 sm:mx-4 lg:mx-6 z-40 transition-all duration-300 safe-pt">
        <div className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-[20px] sm:rounded-[22px] flex items-center justify-between gap-2 sm:gap-3 ${
          isDark ? 'liquid-glass-pill' : 'liquid-glass-light-pill'
        }`}>
          {/* Left: Menu/Sidebar Toggle + Brand + Desktop Repo Pill */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0 min-w-0">
            {analysis && (
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className={`w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-90 shrink-0 ${
                  isDark
                    ? 'hover:bg-white/10 text-[#C8BFC3] hover:text-white'
                    : 'hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
                }`}
                title={sidebarOpen ? 'Collapse Sidebar' : 'Open Menu & Sidebar'}
                aria-label="Toggle Navigation Drawer"
              >
                <Menu className="w-4 h-4 lg:hidden" />
                <span className="hidden lg:inline-flex">
                  {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
                </span>
              </button>
            )}

            <div
              className="flex items-center space-x-2 sm:space-x-2.5 cursor-pointer group shrink-0"
              onClick={() => analysis && setActiveTab('chat')}
            >
              {/* Apple Squircle Brand Emblem */}
              <div className="relative w-8 h-8 rounded-[11px] bg-gradient-to-b from-[#946672] to-[#895C68] flex items-center justify-center text-white shadow-[0_4px_14px_rgba(137,92,104,0.28)] overflow-hidden group-hover:scale-105 transition-transform duration-300">
                <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent pointer-events-none" />
                <Bot className="w-4 h-4 text-white relative z-10" />
              </div>
              <div className="flex items-center space-x-1.5">
                <span className={`font-semibold text-sm tracking-tight ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                  Gitly
                </span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold border ${
                  isDark
                    ? 'bg-[#895C68]/25 text-[#DFBAC4] border-[#A77D87]/30'
                    : 'bg-[#F6EEF0] text-[#895C68] border-[#E9E1E4]'
                }`}>
                  AI
                </span>
              </div>
            </div>

            {/* Active Repository Capsule (Desktop xl+ inline; accessible in drawer on mobile/tablet) */}
            {analysis && (
              <div className={`hidden xl:flex items-center space-x-2 pl-3 border-l ${isDark ? 'border-white/10' : 'border-[#E9E1E4]'}`}>
                <div className={`flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-mono border ${
                  isDark
                    ? 'bg-white/[0.04] border-white/10 text-[#E5DCE0]'
                    : 'bg-[#FFFFFF]/80 border-[#E9E1E4] text-[#30282C] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]'
                }`}>
                  <GitBranch className={`w-3 h-3 ${isDark ? 'text-[#C49AA6]' : 'text-[#71666B]'}`} />
                  <span className="truncate max-w-[130px] font-medium">{analysis.repositoryName}</span>
                  <span className="text-[10px] text-[#998D92]">• {analysis.branch || 'main'}</span>
                </div>

                <button
                  onClick={handleSwitchRepo}
                  className={`text-[11px] font-medium px-2.5 py-1 rounded-lg transition ${
                    isDark
                      ? 'text-[#A89EA3] hover:text-white hover:bg-white/5'
                      : 'text-[#71666B] hover:text-[#30282C] hover:bg-[#F3ECEF]'
                  }`}
                >
                  Switch
                </button>

                <button
                  onClick={handleClearCache}
                  disabled={cacheClearing}
                  className={`text-[11px] transition flex items-center space-x-1 px-2.5 py-1 rounded-full border ${
                    isDark
                      ? 'border-white/10 text-[#A89EA3] hover:text-white hover:bg-white/10'
                      : 'border-[#E9E1E4] bg-white/70 text-[#71666B] hover:text-[#30282C] hover:bg-[#F3ECEF]'
                  }`}
                  title="Purge local cache & re-analyze repository"
                >
                  <RefreshCw className={`w-3 h-3 ${cacheClearing ? 'animate-spin text-[#895C68]' : ''}`} />
                  <span>Clear</span>
                </button>
              </div>
            )}
          </div>

          {/* Center: Tablet & Desktop Segmented Pill Navigation Tabs */}
          {analysis && (
            <nav className={`hidden md:flex items-center p-1 rounded-full border overflow-x-auto ${
              isDark
                ? 'bg-black/35 border-white/10 shadow-[inset_0_1px_1px_rgba(0,0,0,0.35)]'
                : 'bg-[#F0ECEE]/85 border-[#E9E1E4] shadow-[inset_0_1px_2px_rgba(48,40,44,0.04)]'
            }`}>
              {navTabs.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center space-x-1.5 px-3 lg:px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 select-none active:scale-95 shrink-0 ${
                      isActive
                        ? isDark
                          ? 'liquid-glass-active-tab font-medium'
                          : 'liquid-glass-light-active-tab font-medium'
                        : isDark
                        ? 'text-[#A89EA3] hover:text-[#F5EFF1] hover:bg-white/[0.06]'
                        : 'text-[#71666B] hover:text-[#30282C] hover:bg-[#F3ECEF]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : isDark ? 'text-[#998D92]' : 'text-[#71666B]'}`} />
                    <span>{tab.label}</span>
                    {tab.count !== null && (
                      <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : isDark
                          ? 'bg-white/5 text-[#A89EA3]'
                          : 'bg-[#FFFFFF] text-[#71666B] border border-[#E9E1E4]'
                      }`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right: Compact Repo Pill (Mobile tap opens drawer) + Gemini Key + Theme */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            {analysis && (
              <button
                onClick={() => setSidebarOpen(true)}
                className={`hidden sm:inline-flex xl:hidden items-center space-x-1 px-2.5 py-1.5 rounded-full text-[11px] font-mono border max-w-[130px] ${
                  isDark
                    ? 'bg-white/[0.04] border-white/10 text-[#E5DCE0]'
                    : 'bg-white/80 border-[#E9E1E4] text-[#30282C]'
                }`}
                title="Repository & Options"
              >
                <GitBranch className="w-3 h-3 text-[#895C68] shrink-0" />
                <span className="truncate">{analysis.repositoryName.split('/').pop()}</span>
              </button>
            )}

            <button
              onClick={() => setShowKeyInput(!showKeyInput)}
              className={`px-2.5 sm:px-3 py-1.5 min-h-[38px] rounded-full text-xs font-mono border transition-all duration-200 flex items-center space-x-1.5 active:scale-95 ${
                geminiActive
                  ? isDark
                    ? 'border-[#A77D87]/40 bg-[#895C68]/20 text-[#DFBAC4]'
                    : 'border-[#895C68]/30 bg-[#F6EEF0]/90 text-[#895C68] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]'
                  : isDark
                  ? 'border-white/10 hover:bg-white/10 text-[#C8BFC3]'
                  : 'border-[#E9E1E4] bg-white/75 hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
              }`}
              title="Configure Gemini API Key"
              aria-label="Configure Gemini API Key"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{geminiActive ? 'Gemini Live' : 'Set API Key'}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${
                geminiActive ? 'bg-[#895C68]' : 'bg-[#998D92]'
              }`} />
            </button>

            <button
              onClick={() => setIsDark(!isDark)}
              className={`w-10 h-10 sm:w-9 sm:h-9 rounded-full border transition-all duration-200 active:scale-90 flex items-center justify-center ${
                isDark
                  ? 'border-white/10 bg-white/5 hover:bg-white/10 text-[#C8BFC3] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                  : 'border-[#E9E1E4] bg-white/85 hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C] shadow-[0_2px_6px_rgba(48,40,44,0.04),inset_0_1px_0_rgba(255,255,255,0.95)]'
              }`}
              title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
              aria-label="Toggle Light/Dark Mode"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#DFBAC4]" /> : <Moon className="w-4 h-4 text-[#71666B]" />}
            </button>
          </div>
        </div>
      </header>

      {/* Floating Liquid Glass API Key Popover */}
      {showKeyInput && (
        <div className="mx-2.5 sm:mx-4 lg:mx-6 mt-2.5 z-30 transition-all duration-300">
          <form
            onSubmit={handleSaveApiKey}
            className={`px-4 sm:px-5 py-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
              isDark ? 'liquid-glass' : 'liquid-glass-light'
            }`}
          >
            <div className={`flex items-center space-x-2.5 ${isDark ? 'text-[#EAE2E5]' : 'text-[#30282C]'}`}>
              <KeyRound className="w-4 h-4 text-[#895C68] shrink-0" />
              <span><strong>Gemini Live Cloud:</strong> Enter key for real-time AI reasoning:</span>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                type="password"
                value={apiKeyInput}
                onChange={e => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                className={`rounded-xl px-3.5 py-2 sm:py-1.5 text-xs font-mono border focus:outline-none focus:ring-2 focus:ring-[#895C68]/25 flex-1 sm:w-64 min-w-0 ${
                  isDark
                    ? 'bg-black/40 border-white/15 text-white placeholder-[#998D92]'
                    : 'bg-[#FFFFFF] border-[#E9E1E4] text-[#30282C] placeholder-[#998D92]'
                }`}
              />
              <button
                type="submit"
                className="burgundy-glass-btn font-medium text-xs px-4 py-2 sm:py-1.5 rounded-xl min-h-[36px]"
              >
                Save Key
              </button>
              <button
                type="button"
                onClick={() => setShowKeyInput(false)}
                className={`text-xs px-2.5 py-2 sm:py-1.5 rounded-lg transition min-h-[36px] ${
                  isDark ? 'text-[#A89EA3] hover:text-white' : 'text-[#71666B] hover:text-[#30282C]'
                }`}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MOBILE & TABLET SLIDE-OUT GLASS DRAWER (< lg)                             */}
      {/* ========================================================================= */}
      {analysis && sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Repository Navigation Drawer"
        >
          {/* Blurred Backdrop */}
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-sm animate-backdrop-in"
            onClick={() => setSidebarOpen(false)}
          />

          {/* Glass Drawer Panel */}
          <aside className={`relative w-[84vw] max-w-[320px] h-full flex flex-col z-10 animate-drawer-in border-r ${
            isDark
              ? 'bg-[#191517]/95 border-white/10 backdrop-blur-2xl'
              : 'bg-[#F7F5F5]/95 border-[#E9E1E4] backdrop-blur-2xl shadow-2xl'
          }`}>
            {/* Drawer Header */}
            <div className={`px-4 py-3.5 border-b flex items-center justify-between ${
              isDark ? 'border-white/10' : 'border-[#E9E1E4]'
            }`}>
              <div className="flex items-center space-x-2.5">
                <div className="w-7 h-7 rounded-[10px] bg-gradient-to-b from-[#946672] to-[#895C68] flex items-center justify-center text-white">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <span className={`font-semibold text-sm ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                  Gitly AI
                </span>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition active:scale-90 ${
                  isDark ? 'hover:bg-white/10 text-[#C8BFC3]' : 'hover:bg-[#F3ECEF] text-[#71666B]'
                }`}
                aria-label="Close Navigation Drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Repository Info & Actions Card */}
            <div className={`p-3.5 border-b space-y-2.5 ${isDark ? 'border-white/10' : 'border-[#E9E1E4]'}`}>
              <div className={`p-3 rounded-2xl border ${
                isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white/85 border-[#E9E1E4]'
              }`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 min-w-0">
                    <GitBranch className="w-3.5 h-3.5 text-[#895C68] shrink-0" />
                    <span className={`font-mono text-xs font-semibold truncate ${
                      isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'
                    }`}>
                      {analysis.repositoryName}
                    </span>
                  </div>
                  <a
                    href={analysis.repositoryUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 text-[#71666B] hover:text-[#895C68] shrink-0"
                    title="Open on GitHub"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="text-[10px] font-mono text-[#998D92] mt-1">
                  {analysis.branch || 'main'} • {analysis.totalFiles} files
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleSwitchRepo}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border transition min-h-[40px] ${
                    isDark
                      ? 'border-white/10 bg-white/[0.04] text-[#E5DCE0] hover:bg-white/10'
                      : 'border-[#E9E1E4] bg-white/85 text-[#30282C] hover:bg-[#F3ECEF]'
                  }`}
                >
                  Switch Repo
                </button>
                <button
                  onClick={() => {
                    setSidebarOpen(false);
                    handleClearCache();
                  }}
                  disabled={cacheClearing}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border flex items-center justify-center space-x-1.5 transition min-h-[40px] ${
                    isDark
                      ? 'border-white/10 bg-white/[0.04] text-[#C8BFC3] hover:bg-white/10'
                      : 'border-[#E9E1E4] bg-white/85 text-[#71666B] hover:bg-[#F3ECEF]'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cacheClearing ? 'animate-spin text-[#895C68]' : ''}`} />
                  <span>Clear Cache</span>
                </button>
              </div>
            </div>

            {/* Scrollable Drawer Content */}
            <div className="flex-1 overflow-y-auto touch-scroll p-3.5 space-y-5">
              {/* Primary Workspace Views */}
              <div className="space-y-1">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider font-mono text-[#998D92]">
                  Workspace
                </div>
                {navTabs.map(tab => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id as any);
                        setSidebarOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-2xl text-xs font-medium flex items-center justify-between transition min-h-[44px] ${
                        isActive
                          ? isDark
                            ? 'bg-[#895C68]/30 text-[#F5EFF1] border border-[#A77D87]/35'
                            : 'bg-[#F0E6E9] text-[#895C68] font-semibold'
                          : isDark
                          ? 'text-[#C8BFC3] hover:bg-white/[0.06]'
                          : 'text-[#30282C] hover:bg-[#F3ECEF]'
                      }`}
                    >
                      <span className="flex items-center space-x-2.5">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-[#895C68]' : 'text-[#998D92]'}`} />
                        <span>{tab.label}</span>
                      </span>
                      {tab.count !== null && (
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          isDark ? 'bg-white/10 text-[#E5DCE0]' : 'bg-white/90 text-[#71666B] border border-[#E9E1E4]'
                        }`}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* New Chat & Deep Dives */}
              <div className="space-y-2">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider font-mono text-[#998D92]">
                  Copilot Prompts
                </div>
                <button
                  onClick={handleResetToNewChat}
                  className={`w-full py-2.5 px-3.5 rounded-2xl flex items-center justify-between text-xs font-medium min-h-[44px] ${
                    isDark
                      ? 'liquid-glass-interactive text-[#F5EFF1]'
                      : 'liquid-glass-light-interactive text-[#30282C]'
                  }`}
                >
                  <span className="flex items-center space-x-2">
                    <Plus className="w-4 h-4 text-[#895C68]" />
                    <span>New chat</span>
                  </span>
                  <MessageSquare className="w-3.5 h-3.5 text-[#998D92]" />
                </button>

                <div className="space-y-1 pt-1">
                  {defaultQuestions.map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab('chat');
                          setSidebarOpen(false);
                          askQuestion(item.prompt);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-2xl text-xs flex items-center space-x-2.5 transition min-h-[44px] ${
                          isDark
                            ? 'hover:bg-white/[0.07] text-[#C8BFC3] hover:text-[#F5EFF1]'
                            : 'hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#895C68] shrink-0" />
                        <span className="font-medium truncate">{item.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. APPLE LIQUID GLASS LANDING PAGE (RESPONSIVE 320px -> 1920px)           */}
      {/* ========================================================================= */}
      {!analysis ? (
        <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:p-6 text-center max-w-3xl mx-auto w-full relative z-10 my-auto">
          {/* App Squircle */}
          <div className="relative mb-6 sm:mb-7 group">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-[22px] sm:rounded-[26px] bg-gradient-to-b from-[#966874] to-[#895C68] flex items-center justify-center text-white shadow-[0_18px_40px_-8px_rgba(137,92,104,0.32)] overflow-hidden transform group-hover:scale-105 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-transparent to-transparent pointer-events-none" />
              <Bot className="w-8 h-8 sm:w-10 sm:h-10 text-white relative z-10" />
            </div>
            <div className="absolute inset-0 rounded-[22px] sm:rounded-[26px] border border-white/30 pointer-events-none" />
          </div>

          {/* Claude-Inspired Lora Heading */}
          <h1 className={`font-serif text-[28px] leading-[1.2] sm:text-4xl md:text-[44px] md:leading-[1.15] font-normal tracking-tight mb-3 px-2 ${
            isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'
          }`}>
            Visual intelligence for code.
          </h1>

          <p className={`text-[13px] sm:text-sm md:text-[15px] max-w-lg mx-auto mb-7 sm:mb-9 leading-relaxed font-normal px-2 ${
            isDark ? 'text-[#A89EA3]' : 'text-[#71666B]'
          }`}>
            Explore architecture topology, inspect data models, and understand complex codebases with refined clarity.
          </p>

          {/* Responsive Floating Liquid Glass Search Pill / Card */}
          <form
            onSubmit={handleAnalyze}
            className={`w-full rounded-3xl sm:rounded-full p-3 sm:p-2 sm:pl-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-2 transition-all duration-300 ${
              isDark ? 'liquid-glass-pill' : 'liquid-glass-light-pill'
            }`}
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="shrink-0 pl-1 sm:pl-0">
                <FolderGit2 className={`w-5 h-5 ${isDark ? 'text-[#C49AA6]' : 'text-[#71666B]'}`} />
              </div>

              <input
                type="text"
                required
                value={repoUrl}
                onChange={e => setRepoUrl(e.target.value)}
                placeholder="Paste public GitHub repository URL..."
                className={`flex-1 min-w-0 bg-transparent px-1 sm:px-2 py-2 text-sm focus:outline-none ${
                  isDark ? 'text-[#F5EFF1] placeholder-[#998D92]' : 'text-[#30282C] placeholder-[#998D92]'
                }`}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={branch}
                onChange={e => setBranch(e.target.value)}
                placeholder="branch (opt)"
                className={`flex-1 sm:flex-none sm:w-28 bg-transparent px-3 py-2 sm:py-1.5 text-xs font-mono rounded-2xl sm:rounded-full border focus:outline-none transition-colors min-h-[40px] sm:min-h-0 ${
                  isDark
                    ? 'border-white/10 text-[#EAE2E5] placeholder-[#998D92] focus:border-[#A77D87]'
                    : 'border-[#E9E1E4] bg-[#F7F5F5]/60 text-[#30282C] placeholder-[#998D92] focus:border-[#895C68]'
                }`}
              />

              <button
                type="submit"
                disabled={loading || !repoUrl.trim()}
                className={`h-11 px-5 sm:px-0 sm:w-11 rounded-2xl sm:rounded-full flex items-center justify-center gap-1.5 shrink-0 transition-all duration-200 text-xs font-medium ${
                  repoUrl.trim() && !loading
                    ? 'burgundy-glass-btn'
                    : isDark
                    ? 'bg-white/5 text-[#71666B] border border-white/5 cursor-not-allowed'
                    : 'bg-[#F0ECEE] text-[#998D92] border border-[#E9E1E4] cursor-not-allowed'
                }`}
                title="Analyze Repository"
              >
                <span className="sm:hidden">{loading ? 'Analyzing...' : 'Analyze'}</span>
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
              </button>
            </div>
          </form>

          {/* Quick-Launch Repository Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6 text-xs">
            <span className="text-[11px] font-medium text-[#998D92] w-full sm:w-auto mb-0.5 sm:mb-0">Quick Explore:</span>
            {[
              { label: 'facebook/react', url: 'https://github.com/facebook/react' },
              { label: 'fastapi', url: 'https://github.com/fastapi/fastapi' },
              { label: 'express', url: 'https://github.com/expressjs/express' },
              { label: 'spring-petclinic', url: 'https://github.com/spring-projects/spring-petclinic' }
            ].map(p => (
              <button
                key={p.label}
                type="button"
                onClick={() => handleAnalyze(undefined, p.url)}
                className={`px-3.5 py-2 sm:py-1.5 rounded-full font-mono text-[11px] transition-all duration-200 active:scale-95 min-h-[36px] ${
                  isDark
                    ? 'liquid-glass-ultra-thin hover:border-[#A77D87]/40 text-[#C8BFC3] hover:text-white'
                    : 'liquid-glass-light-ultra-thin hover:bg-[#F3ECEF] hover:border-[#D9CCD1] text-[#71666B] hover:text-[#30282C]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Liquid Glass Progress Card */}
          {loading && (
            <div className={`mt-7 p-4 sm:p-5 rounded-3xl flex items-center space-x-3.5 sm:space-x-4 text-xs max-w-md w-full ${
              isDark ? 'liquid-glass' : 'liquid-glass-light'
            }`}>
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border ${
                isDark ? 'bg-[#895C68]/20 border-[#A77D87]/30' : 'bg-[#F6EEF0] border-[#E9E1E4]'
              }`}>
                <RefreshCw className="w-5 h-5 animate-spin text-[#895C68]" />
              </div>
              <div className="text-left font-mono min-w-0">
                <div className={`font-semibold ${isDark ? 'text-[#DFBAC4]' : 'text-[#895C68]'}`}>
                  Synthesizing codebase architecture...
                </div>
                <div className={`text-[11px] mt-0.5 ${isDark ? 'text-[#A89EA3]' : 'text-[#71666B]'}`}>
                  Extracting layers, data models, and Gitly AI copilot.
                </div>
              </div>
            </div>
          )}

          {/* Error Notification */}
          {error && (
            <div className={`mt-7 p-4 rounded-3xl border text-xs flex items-center space-x-3 text-left font-mono max-w-md w-full break-words ${
              isDark
                ? 'bg-[#895C68]/15 border-[#A77D87]/35 text-[#F0D8DF]'
                : 'bg-[#F6EEF0] border-[#DFC7CE] text-[#6E3F4C]'
            }`}>
              <AlertCircle className="w-5 h-5 shrink-0 text-[#895C68]" />
              <span className="min-w-0">{error}</span>
            </div>
          )}
        </main>
      ) : (
        /* ========================================================================= */
        /* 2. REPOSITORY ANALYZED INTERFACE                                          */
        /* ========================================================================= */
        <div className="flex-1 flex flex-col overflow-hidden pt-2 sm:pt-3 relative z-10">
          <div className="flex-1 flex overflow-hidden min-w-0">
            {/* ------------------------------------------------------------------- */}
            {/* TAB 1: GITLY AI COPILOT INTERFACE                                   */}
            {/* ------------------------------------------------------------------- */}
            {activeTab === 'chat' && (
              <div className="flex-1 flex w-full h-[calc(100dvh-70px)] sm:h-[calc(100dvh-80px)] overflow-hidden min-w-0">
                {/* Desktop Docked Frosted Glass Sidebar (lg+ only; mobile/tablet uses slide-out drawer) */}
                {sidebarOpen && (
                  <aside className={`hidden lg:flex w-64 xl:w-72 border-r flex-col shrink-0 transition-all duration-300 backdrop-blur-2xl ${
                    isDark
                      ? 'bg-black/25 border-white/10'
                      : 'bg-[#F0ECEE]/70 border-[#E9E1E4]'
                  }`}>
                    {/* Top: New Chat Button */}
                    <div className={`p-3.5 border-b ${isDark ? 'border-white/5' : 'border-[#E9E1E4]'}`}>
                      <button
                        onClick={handleResetToNewChat}
                        className={`w-full py-2.5 px-3.5 rounded-2xl flex items-center justify-between text-xs font-medium ${
                          isDark
                            ? 'liquid-glass-interactive text-[#F5EFF1]'
                            : 'liquid-glass-light-interactive text-[#30282C]'
                        }`}
                      >
                        <span className="flex items-center space-x-2">
                          <Plus className="w-4 h-4 text-[#895C68]" />
                          <span>New chat</span>
                        </span>
                        <MessageSquare className="w-3.5 h-3.5 text-[#998D92]" />
                      </button>
                    </div>

                    {/* Explore Deep Dives */}
                    <div className="flex-1 overflow-y-auto p-3 space-y-1">
                      <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider font-mono text-[#998D92]">
                        Deep Dives
                      </div>
                      {defaultQuestions.map(item => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => askQuestion(item.prompt)}
                            className={`w-full text-left p-2.5 rounded-2xl text-xs flex items-center space-x-2.5 transition-all duration-200 group active:scale-[0.99] ${
                              isDark
                                ? 'hover:bg-white/[0.07] text-[#C8BFC3] hover:text-[#F5EFF1]'
                                : 'hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
                            }`}
                          >
                            <div className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                              isDark
                                ? 'bg-white/[0.04] border-white/10 text-[#998D92] group-hover:bg-[#895C68]/25 group-hover:border-[#A77D87]/35 group-hover:text-[#DFBAC4]'
                                : 'bg-[#FFFFFF]/80 border-[#E9E1E4] text-[#71666B] group-hover:bg-[#F6EEF0] group-hover:border-[#DFCFD4] group-hover:text-[#895C68]'
                            }`}>
                              <Icon className="w-3.5 h-3.5" />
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
                      isDark ? 'border-white/10 bg-black/20 text-[#998D92]' : 'border-[#E9E1E4] bg-white/55 text-[#71666B]'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className={`font-semibold truncate ${isDark ? 'text-[#EAE2E5]' : 'text-[#30282C]'}`}>
                          {analysis.repositoryName}
                        </span>
                        <a
                          href={analysis.repositoryUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-[#895C68] flex items-center space-x-1 transition-colors"
                          title="Open on GitHub"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                      <div className="text-[10px] text-[#998D92]">
                        {analysis.totalFiles} files • {Object.keys(analysis.languageDistribution || {})[0] || 'Code'}
                      </div>
                    </div>
                  </aside>
                )}

                {/* Center Conversation Stream & Floating Prompt Dock */}
                <main className="flex-1 flex flex-col h-full overflow-hidden relative min-w-0">
                  {/* Messages Scroll Area */}
                  <div className="flex-1 overflow-y-auto touch-scroll px-3 sm:px-4 pt-3 sm:pt-6 pb-2">
                    <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6 min-w-0">
                      {chatMessages.length === 1 && chatMessages[0].role === 'assistant' ? (
                        /* Starter View with Apple Liquid Glass Suggestion Tiles */
                        <div className="py-4 sm:py-8 space-y-6 sm:space-y-8 text-center">
                          <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-[20px] sm:rounded-[22px] bg-gradient-to-b from-[#966874] to-[#895C68] flex items-center justify-center text-white mx-auto shadow-[0_12px_30px_-6px_rgba(137,92,104,0.32)] overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent pointer-events-none" />
                            <Bot className="w-7 h-7 sm:w-8 sm:h-8 text-white relative z-10" />
                          </div>

                          <div className="px-2">
                            <h2 className={`font-serif text-xl sm:text-[26px] font-normal mb-2 tracking-tight ${
                              isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'
                            }`}>
                              Explore {analysis.repositoryName} with Gitly AI
                            </h2>
                            <p className={`text-xs ${isDark ? 'text-[#A89EA3]' : 'text-[#71666B]'}`}>
                              Ask architecture questions, request sequence diagrams, or choose a topic:
                            </p>
                          </div>

                          {/* 4 Apple Liquid Glass Suggestion Cards */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5 text-left">
                            {defaultQuestions.slice(0, 4).map(card => {
                              const Icon = card.icon;
                              return (
                                <button
                                  key={card.id}
                                  onClick={() => askQuestion(card.prompt)}
                                  className={`p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl text-left flex flex-col justify-between space-y-2 sm:space-y-2.5 group min-h-[76px] ${
                                    isDark ? 'liquid-glass-interactive' : 'liquid-glass-light-interactive'
                                  }`}
                                >
                                  <div className="flex items-center space-x-2.5">
                                    <div className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                                      isDark
                                        ? 'bg-white/[0.05] border-white/10 text-[#C8BFC3] group-hover:bg-[#895C68]/25 group-hover:text-[#DFBAC4]'
                                        : 'bg-[#F7F5F5] border-[#E9E1E4] text-[#71666B] group-hover:bg-[#F6EEF0] group-hover:text-[#895C68]'
                                    }`}>
                                      <Icon className="w-4 h-4" />
                                    </div>
                                    <span className={`font-semibold text-xs tracking-tight ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                                      {card.title}
                                    </span>
                                  </div>
                                  <div className={`text-[11px] leading-relaxed ${isDark ? 'text-[#A89EA3]' : 'text-[#71666B]'}`}>
                                    {card.description}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        /* Normal Conversation Message Flow */
                        chatMessages.map((m, idx) => {
                          if (m.role === 'assistant' && !m.text && chatLoading && idx === chatMessages.length - 1) {
                            return null;
                          }
                          return (
                          <div
                            key={idx}
                            className={`flex items-start gap-2.5 sm:gap-3.5 min-w-0 ${
                              m.role === 'user' ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            {m.role === 'assistant' && (
                              <div className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-xl sm:rounded-2xl bg-gradient-to-b from-[#966874] to-[#895C68] flex items-center justify-center text-white shrink-0 mt-0.5 shadow-[0_4px_12px_rgba(137,92,104,0.25)] overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-transparent pointer-events-none" />
                                <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white relative z-10" />
                              </div>
                            )}

                            <div
                              className={`leading-relaxed text-[13px] sm:text-xs md:text-sm min-w-0 ${
                                m.role === 'user'
                                  ? isDark
                                    ? 'liquid-glass-user-bubble rounded-[20px] sm:rounded-[22px] rounded-tr-sm px-4 sm:px-5 py-2.5 sm:py-3 max-w-[86%] sm:max-w-xl break-words'
                                    : 'liquid-glass-light-user-bubble rounded-[20px] sm:rounded-[22px] rounded-tr-sm px-4 sm:px-5 py-2.5 sm:py-3 max-w-[86%] sm:max-w-xl break-words'
                                  : 'flex-1 max-w-full sm:max-w-3xl'
                              }`}
                            >
                              {/* Assistant Reasoning Accordion */}
                              {m.thoughts && m.thoughts.length > 0 && (
                                <details className={`mb-3 border-b pb-2 text-xs group ${isDark ? 'border-white/10' : 'border-[#E9E1E4]'}`}>
                                  <summary className={`cursor-pointer font-mono flex items-center space-x-2 select-none py-0.5 ${
                                    isDark ? 'text-[#A89EA3] hover:text-[#DFBAC4]' : 'text-[#71666B] hover:text-[#895C68]'
                                  }`}>
                                    <Sparkles className="w-3.5 h-3.5 text-[#895C68] shrink-0" />
                                    <span className="truncate">Thought for {m.thoughts.length} steps</span>
                                    <ChevronRight className="w-3.5 h-3.5 transition-transform group-open:rotate-90 ml-auto shrink-0" />
                                  </summary>
                                  <div className={`mt-2 pl-3 border-l space-y-1.5 font-mono text-[11px] ${
                                    isDark ? 'border-[#A77D87]/40 text-[#C8BFC3]' : 'border-[#A77D87]/60 text-[#71666B]'
                                  }`}>
                                    {m.thoughts.map((t, i) => (
                                      <div key={i} className="flex items-start space-x-2">
                                        <Check className="w-3 h-3 text-[#895C68] shrink-0 mt-0.5" />
                                        <span className="min-w-0 break-words">{t}</span>
                                      </div>
                                    ))}
                                  </div>
                                </details>
                              )}

                              {m.role === 'assistant' ? (
                                <MarkdownViewer content={m.text} isDark={isDark} />
                              ) : (
                                <div className="whitespace-pre-wrap break-words">{m.text}</div>
                              )}

                              {/* Referenced Files Pill List (Horizontally scrollable on narrow mobile, wraps on sm+) */}
                              {m.files && m.files.length > 0 && (
                                <div className={`mt-3.5 pt-3 border-t flex items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible pb-1 sm:pb-0 touch-scroll ${
                                  isDark ? 'border-white/10' : 'border-[#E9E1E4]'
                                }`}>
                                  <span className="text-[10px] text-[#998D92] font-mono shrink-0">Files:</span>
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
                                      className={`text-[10px] font-mono px-2.5 py-1 sm:py-0.5 rounded-full transition-all duration-200 border shrink-0 max-w-[240px] truncate ${
                                        isDark
                                          ? 'bg-white/[0.04] hover:bg-[#895C68]/25 text-[#C8BFC3] hover:text-[#F5EFF1] border-white/10'
                                          : 'bg-[#FFFFFF]/80 hover:bg-[#F0E6E9] text-[#71666B] hover:text-[#895C68] border-[#E9E1E4]'
                                      }`}
                                      title={f}
                                    >
                                      {f}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {/* Message Footer: Engine, Latency, Tokens & IST Timestamp */}
                              <div className={`mt-2 text-[10px] font-mono flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[#998D92] ${
                                m.role === 'user' ? 'justify-end' : 'justify-start'
                              }`}>
                                {m.role === 'assistant' && (
                                  <>
                                    <span>{m.engine || (geminiActive ? 'Gemini 3.5 Flash-Lite' : 'Gitly AI Engine')}</span>
                                    {m.latencyMs ? <span>• {m.latencyMs}ms</span> : null}
                                    {m.totalTokens && m.totalTokens > 0 ? <span>• {m.totalTokens} tok</span> : null}
                                    <span>•</span>
                                  </>
                                )}
                                <span>{formatToIST(m.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                          );
                        })
                      )}

                      {/* Assistant Typing Bubble (only before first streamed token arrives) */}
                      {chatLoading && !chatMessages[chatMessages.length - 1]?.text && (
                        <div className="flex items-start gap-2.5 sm:gap-3.5 justify-start">
                          <div className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-xl sm:rounded-2xl bg-gradient-to-b from-[#966874] to-[#895C68] flex items-center justify-center text-white shrink-0 mt-0.5 shadow-[0_4px_12px_rgba(137,92,104,0.25)] overflow-hidden">
                            <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                          </div>
                          <div className={`p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl flex items-center space-x-2.5 text-xs font-mono ${
                            isDark ? 'liquid-glass text-[#EAE2E5]' : 'liquid-glass-light text-[#71666B]'
                          }`}>
                            <RefreshCw className="w-4 h-4 animate-spin text-[#895C68] shrink-0" />
                            <span>Gitly AI is reasoning through codebase...</span>
                          </div>
                        </div>
                      )}

                      <div ref={chatEndRef} className="h-3 sm:h-6" />
                    </div>
                  </div>

                  {/* Floating Liquid Glass Multiline Prompt Dock */}
                  <div className={`px-2.5 sm:px-4 pt-2 transition-all duration-200 relative z-20 ${
                    inputFocused ? 'pb-2.5 safe-pb' : 'pb-[76px] md:pb-4'
                  }`}>
                    <form
                      onSubmit={handleSendChat}
                      className={`max-w-3xl mx-auto rounded-[24px] sm:rounded-[26px] p-1.5 pl-3.5 sm:p-2 sm:pl-4 flex items-end gap-2 transition-all duration-300 ${
                        isDark ? 'liquid-glass-pill' : 'liquid-glass-light-pill'
                      }`}
                    >
                      <textarea
                        ref={chatTextareaRef}
                        rows={1}
                        value={chatQuestion}
                        onFocus={() => setInputFocused(true)}
                        onBlur={() => setTimeout(() => setInputFocused(false), 120)}
                        onChange={e => setChatQuestion(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendChat();
                          }
                        }}
                        placeholder={`Message Gitly AI about ${analysis.repositoryName}...`}
                        className={`flex-1 min-w-0 bg-transparent px-1 sm:px-2 py-2 text-[14px] sm:text-sm leading-relaxed focus:outline-none resize-none max-h-[120px] overflow-y-auto ${
                          isDark ? 'text-[#F5EFF1] placeholder-[#998D92]' : 'text-[#30282C] placeholder-[#998D92]'
                        }`}
                      />

                      <button
                        type="submit"
                        disabled={chatLoading || !chatQuestion.trim()}
                        className={`w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${
                          chatQuestion.trim() && !chatLoading
                            ? 'burgundy-glass-btn'
                            : isDark
                            ? 'bg-white/5 text-[#71666B] cursor-not-allowed'
                            : 'bg-[#F0ECEE] text-[#998D92] cursor-not-allowed'
                        }`}
                        title="Send Message"
                        aria-label="Send Message"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                    </form>

                    <div className="hidden md:flex text-center mt-2 items-center justify-center space-x-1.5 text-[#998D92]">
                      <span className="text-[10px]">Gitly Copilot</span>
                      <span className="text-[10px]">•</span>
                      <span className="text-[10px] flex items-center space-x-1">
                        <span>Press</span>
                        <kbd className={`px-1.5 py-0.2 rounded text-[9px] font-mono border ${
                          isDark ? 'border-white/10 bg-white/5 text-[#C8BFC3]' : 'border-[#E9E1E4] bg-white/80 text-[#71666B]'
                        }`}>Enter ↵</kbd>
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
              <div className="flex-1 overflow-y-auto touch-scroll p-3 sm:p-6 pb-24 md:pb-6 min-w-0">
                <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto">
                  <MermaidChart
                    chart={analysis.architecture?.mermaidChart || analysis.architecture?.mermaidDiagram || ''}
                    title={`${analysis.repositoryName} — Architecture Topology`}
                    isDark={isDark}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className={`p-5 sm:p-6 rounded-2xl sm:rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <h3 className={`font-serif text-base font-medium mb-2.5 flex items-center space-x-2 ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                        <Share2 className="w-4 h-4 text-[#895C68] shrink-0" />
                        <span>Architecture Overview</span>
                      </h3>
                      <p className={`text-[13px] sm:text-xs leading-[1.65] ${isDark ? 'text-[#C8BFC3]' : 'text-[#71666B]'}`}>
                        {stripHtml(analysis.architecture?.explanation || '')}
                      </p>
                    </div>

                    <div className={`p-5 sm:p-6 rounded-2xl sm:rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <h3 className={`font-serif text-base font-medium mb-3.5 flex items-center space-x-2 ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                        <Layers className="w-4 h-4 text-[#895C68] shrink-0" />
                        <span>Architectural Layers ({analysis.architecture?.layers?.length || 0})</span>
                      </h3>
                      <div className="space-y-2">
                        {(analysis.architecture?.layers || []).map((layer: any, idx: number) => (
                          <div key={idx} className={`p-3 rounded-2xl border text-xs ${
                            isDark ? 'bg-white/[0.04] border-white/10' : 'bg-[#F7F5F5]/80 border-[#E9E1E4]'
                          }`}>
                            <div className={`font-semibold ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>{layer.name}</div>
                            <div className={`text-[11px] mt-0.5 leading-relaxed ${isDark ? 'text-[#A89EA3]' : 'text-[#71666B]'}`}>
                              {layer.responsibility}
                            </div>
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
              <div className="flex-1 overflow-y-auto touch-scroll p-3 sm:p-6 pb-24 md:pb-6 min-w-0">
                <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto">
                  <div className={`p-4 sm:p-8 rounded-2xl sm:rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                    <h3 className={`font-serif text-base sm:text-lg font-medium mb-2.5 flex items-center space-x-2 ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                      <Database className="w-4 h-4 text-[#895C68] shrink-0" />
                      <span>Persistence & Data Flow</span>
                    </h3>
                    <div className={`text-[13px] sm:text-xs leading-[1.65] mb-4 ${isDark ? 'text-[#C8BFC3]' : 'text-[#71666B]'}`}>
                      {analysis.databaseInfo?.dataFlowSummary}
                    </div>

                    {analysis.databaseInfo?.mermaidErDiagram && (
                      <div className="my-4 sm:my-5">
                        <MermaidChart
                          chart={analysis.databaseInfo.mermaidErDiagram}
                          title="Entity Models Relationship"
                          isDark={isDark}
                        />
                      </div>
                    )}

                    <div className={`text-xs font-semibold mb-2.5 ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                      Discovered Models & Tables ({analysis.databaseInfo?.detectedModels?.length || 0}):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(analysis.databaseInfo?.detectedModels || []).map((m: string, idx: number) => (
                        <span key={idx} className={`px-3 py-1.5 rounded-full text-xs font-mono border flex items-center space-x-1.5 ${
                          isDark
                            ? 'bg-[#895C68]/20 text-[#DFBAC4] border-[#A77D87]/30'
                            : 'bg-[#F6EEF0] text-[#895C68] border-[#E9E1E4]'
                        }`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#895C68] shrink-0" />
                          <span className="break-all">{m}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------------- */}
            {/* TAB 4: REPOSITORY FILES EXPLORER TAB (MOBILE PANE SWITCH + SPLIT)   */}
            {/* ------------------------------------------------------------------- */}
            {activeTab === 'explorer' && (
              <div className="flex-1 p-3 sm:p-6 pb-24 md:pb-6 overflow-hidden flex flex-col min-w-0">
                {/* Mobile Tree / Code Switcher */}
                <div className="md:hidden mb-3 flex items-center justify-center shrink-0">
                  <div className={`p-1 rounded-full border grid grid-cols-2 w-full max-w-xs ${
                    isDark ? 'bg-black/35 border-white/10' : 'bg-[#F0ECEE]/85 border-[#E9E1E4]'
                  }`}>
                    <button
                      onClick={() => setMobileExplorerPane('tree')}
                      className={`py-1.5 px-3 rounded-full text-xs font-medium transition min-h-[36px] ${
                        mobileExplorerPane === 'tree'
                          ? isDark ? 'liquid-glass-active-tab' : 'liquid-glass-light-active-tab'
                          : isDark ? 'text-[#A89EA3]' : 'text-[#71666B]'
                      }`}
                    >
                      Files ({analysis.totalFiles})
                    </button>
                    <button
                      onClick={() => setMobileExplorerPane('code')}
                      className={`py-1.5 px-3 rounded-full text-xs font-medium transition min-h-[36px] truncate ${
                        mobileExplorerPane === 'code'
                          ? isDark ? 'liquid-glass-active-tab' : 'liquid-glass-light-active-tab'
                          : isDark ? 'text-[#A89EA3]' : 'text-[#71666B]'
                      }`}
                    >
                      {selectedFileNode?.name || 'Code Viewer'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-[calc(100dvh-204px)] md:h-[calc(100dvh-132px)] max-w-6xl mx-auto w-full min-w-0">
                  {/* File Tree Left Glass Pane */}
                  <div className={`${
                    mobileExplorerPane === 'tree' ? 'flex' : 'hidden md:flex'
                  } md:col-span-5 p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl flex-col overflow-hidden min-w-0 ${
                    isDark ? 'liquid-glass' : 'liquid-glass-light'
                  }`}>
                    <div className="flex items-center justify-between mb-3 shrink-0">
                      <div className="text-xs font-semibold uppercase tracking-wider font-mono text-[#71666B]">
                        File Tree ({analysis.totalFiles} files)
                      </div>
                      <span className={`text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full border ${
                        isDark
                          ? 'bg-[#895C68]/20 text-[#DFBAC4] border-[#A77D87]/30'
                          : 'bg-[#F6EEF0] text-[#895C68] border-[#E9E1E4]'
                      }`}>
                        {analysis.branch || 'main'}
                      </span>
                    </div>

                    <div className="flex-1 overflow-y-auto touch-scroll space-y-0.5 pr-1">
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
                  <div className={`${
                    mobileExplorerPane === 'code' ? 'flex' : 'hidden md:flex'
                  } md:col-span-7 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl flex-col overflow-hidden min-w-0 ${
                    isDark ? 'liquid-glass' : 'liquid-glass-light'
                  }`}>
                    {selectedFileNode ? (
                      <>
                        <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b shrink-0 ${
                          isDark ? 'border-white/10' : 'border-[#E9E1E4]'
                        }`}>
                          <div className="flex items-center space-x-2 min-w-0 flex-1">
                            <button
                              onClick={() => setMobileExplorerPane('tree')}
                              className={`md:hidden p-1.5 rounded-lg shrink-0 ${
                                isDark ? 'hover:bg-white/10 text-[#C8BFC3]' : 'hover:bg-[#F3ECEF] text-[#71666B]'
                              }`}
                              aria-label="Back to File Tree"
                            >
                              <ArrowLeft className="w-4 h-4" />
                            </button>
                            {selectedFileNode.type === 'DIRECTORY' ? (
                              <Folder className="w-4 h-4 text-[#A77D87] shrink-0" />
                            ) : (
                              <FileCode className={`w-4 h-4 shrink-0 ${isDark ? 'text-[#C49AA6]' : 'text-[#71666B]'}`} />
                            )}
                            <span className={`font-mono text-xs font-semibold truncate min-w-0 ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                              {selectedFileNode.path}
                            </span>
                          </div>

                          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
                            {selectedFileNode.language && (
                              <span className={`hidden sm:inline-block text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${
                                isDark ? 'bg-white/10 border-white/10 text-[#C8BFC3]' : 'bg-[#F0ECEE] border-[#E9E1E4] text-[#71666B]'
                              }`}>
                                {selectedFileNode.language}
                              </span>
                            )}
                            {selectedFileNode.sizeBytes > 0 && (
                              <span className="text-[10px] font-mono text-[#998D92]">
                                {formatBytes(selectedFileNode.sizeBytes)}
                              </span>
                            )}
                            {selectedFileNode.type === 'FILE' && (
                              <button
                                onClick={() => {
                                  setActiveTab('chat');
                                  askQuestion(`Explain the functions, architectural role, and implementation logic of ${selectedFileNode.path}`);
                                }}
                                className={`px-3 py-1.5 sm:py-1 rounded-full text-[11px] font-mono flex items-center space-x-1.5 border transition-all duration-200 font-medium active:scale-95 min-h-[34px] sm:min-h-0 ${
                                  isDark
                                    ? 'border-[#A77D87]/35 bg-[#895C68]/20 text-[#DFBAC4] hover:bg-[#895C68]/30'
                                    : 'border-[#E9E1E4] bg-[#F6EEF0] text-[#895C68] hover:bg-[#F0E6E9]'
                                }`}
                                title={`Ask Gitly AI to explain ${selectedFileNode.path}`}
                              >
                                <Sparkles className="w-3.5 h-3.5 text-[#895C68]" />
                                <span>Ask AI</span>
                              </button>
                            )}
                            {selectedFileContent !== null && (
                              <button
                                onClick={handleCopyFileContent}
                                className={`px-2.5 py-1.5 sm:py-1 rounded-full text-[11px] font-mono flex items-center space-x-1 border transition-all duration-200 active:scale-95 min-h-[34px] sm:min-h-0 ${
                                  isDark
                                    ? 'border-white/10 hover:bg-white/10 text-[#C8BFC3]'
                                    : 'border-[#E9E1E4] bg-white/80 hover:bg-[#F3ECEF] text-[#71666B] hover:text-[#30282C]'
                                }`}
                                title="Copy file content"
                              >
                                {copiedFile ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-[#895C68]" />
                                    <span className="text-[#895C68] font-medium">Copied</span>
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
                          <div className="flex-1 flex flex-col items-center justify-center space-y-2 text-xs font-mono text-[#71666B]">
                            <RefreshCw className="w-5 h-5 animate-spin text-[#895C68]" />
                            <span>Loading file content from repository...</span>
                          </div>
                        ) : fileError ? (
                          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 font-mono">
                            <AlertCircle className="w-6 h-6 text-[#895C68]" />
                            <div className={`text-xs ${isDark ? 'text-[#DFBAC4]' : 'text-[#6E3F4C]'}`}>{fileError}</div>
                            <button
                              onClick={() => handleSelectFile(selectedFileNode)}
                              className="text-xs text-[#895C68] hover:underline flex items-center space-x-1"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Retry loading</span>
                            </button>
                          </div>
                        ) : selectedFileNode.type === 'DIRECTORY' ? (
                          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2 font-mono text-[#71666B]">
                            <Folder className="w-10 h-10 text-[#A77D87] opacity-70" />
                            <div className={`text-xs font-medium ${isDark ? 'text-[#EAE2E5]' : 'text-[#30282C]'}`}>
                              {selectedFileNode.name}
                            </div>
                            <div className="text-[11px] text-[#998D92]">
                              Directory contains {selectedFileNode.children?.length || 0} items. Select any file from the tree to view its source code.
                            </div>
                          </div>
                        ) : selectedFileContent !== null ? (
                          <div className={`flex-1 overflow-auto touch-scroll p-3.5 sm:p-4 rounded-2xl font-mono text-[11.5px] sm:text-xs leading-relaxed border ${
                            isDark
                              ? 'bg-[#120F11]/90 border-white/5 text-[#EAE2E5] selection:bg-[#895C68]/30'
                              : 'bg-[#F7F5F5]/85 border-[#E9E1E4] text-[#30282C] selection:bg-[#895C68]/20'
                          }`}>
                            <pre className="whitespace-pre">{selectedFileContent}</pre>
                          </div>
                        ) : (
                          <div className="flex-1 flex items-center justify-center text-xs text-[#998D92] font-mono">
                            Select a file from the tree to inspect its source code.
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex-1 flex items-center justify-center text-xs text-[#998D92] font-mono">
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
              <div className="flex-1 overflow-y-auto touch-scroll p-3 sm:p-6 pb-24 md:pb-6 min-w-0">
                <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto">
                  <div className={`p-5 sm:p-8 rounded-2xl sm:rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                      <span className={`text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full border ${
                        isDark
                          ? 'bg-[#895C68]/20 text-[#DFBAC4] border-[#A77D87]/30'
                          : 'bg-[#F6EEF0] text-[#895C68] border-[#E9E1E4]'
                      }`}>
                        {analysis.overview?.applicationType || 'Application'}
                      </span>
                      <a
                        href={analysis.repositoryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`text-xs font-mono flex items-center space-x-1.5 transition ${
                          isDark ? 'text-[#A89EA3] hover:text-white' : 'text-[#71666B] hover:text-[#30282C]'
                        }`}
                      >
                        <span>GitHub</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <h2 className={`font-serif text-xl sm:text-2xl font-normal mb-3 tracking-tight break-words ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                      {analysis.repositoryName}
                    </h2>
                    <div className="text-xs leading-relaxed mb-4">
                      <MarkdownViewer content={analysis.overview?.purpose || ''} isDark={isDark} />
                    </div>
                    {analysis.overview?.businessFunctionality && (
                      <div className={`p-4 rounded-2xl border text-[13px] sm:text-xs leading-[1.65] ${
                        isDark ? 'bg-white/[0.04] border-white/10 text-[#C8BFC3]' : 'bg-[#F7F5F5]/80 border-[#E9E1E4] text-[#71666B]'
                      }`}>
                        {stripHtml(analysis.overview.businessFunctionality)}
                      </div>
                    )}
                  </div>

                  {/* 3 Modular Apple Liquid Glass Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className={`p-5 sm:p-6 rounded-2xl sm:rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <div className={`text-xs font-semibold mb-3.5 flex items-center space-x-2 ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                        <Code className="w-4 h-4 text-[#71666B]" />
                        <span>Languages</span>
                      </div>
                      <div className="space-y-2.5">
                        {Object.entries(analysis.languageDistribution || {}).map(([lang, count]: any) => (
                          <div key={lang} className="flex items-center justify-between text-xs font-mono">
                            <span className={isDark ? 'text-[#D4CBD0]' : 'text-[#30282C]'}>{lang}</span>
                            <span className="text-[#998D92] text-[11px]">{count} files</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className={`p-5 sm:p-6 rounded-2xl sm:rounded-3xl ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <div className={`text-xs font-semibold mb-3.5 flex items-center space-x-2 ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                        <Cpu className="w-4 h-4 text-[#71666B]" />
                        <span>Frameworks</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(analysis.detectedFrameworks || []).map((f: string) => (
                          <span key={f} className={`px-2.5 py-1 rounded-full text-xs font-mono border ${
                            isDark
                              ? 'bg-[#895C68]/20 text-[#DFBAC4] border-[#A77D87]/30'
                              : 'bg-[#F6EEF0] text-[#895C68] border-[#E9E1E4]'
                          }`}>
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className={`p-5 sm:p-6 rounded-2xl sm:rounded-3xl sm:col-span-2 lg:col-span-1 ${isDark ? 'liquid-glass' : 'liquid-glass-light'}`}>
                      <div className={`text-xs font-semibold mb-3.5 flex items-center space-x-2 ${isDark ? 'text-[#F5EFF1]' : 'text-[#30282C]'}`}>
                        <Database className="w-4 h-4 text-[#71666B]" />
                        <span>Database & Models</span>
                      </div>
                      <div className={`text-xs font-mono ${isDark ? 'text-[#D4CBD0]' : 'text-[#30282C]'}`}>
                        {analysis.databaseInfo?.databaseTechnology || 'Standard Persistence'}
                      </div>
                      <div className="text-[11px] text-[#998D92] mt-2">
                        {analysis.databaseInfo?.detectedModels?.length || 0} models detected
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* =================================================================== */}
          {/* MOBILE FLOATING BOTTOM GLASS NAVIGATION BAR (< md, hides on focus)  */}
          {/* =================================================================== */}
          {!inputFocused && (
            <nav
              className="fixed bottom-2.5 inset-x-2.5 z-30 md:hidden safe-pb pointer-events-none"
              aria-label="Mobile Navigation"
            >
              <div className={`pointer-events-auto rounded-[22px] p-1 grid grid-cols-5 gap-0.5 ${
                isDark ? 'liquid-glass-pill' : 'liquid-glass-light-pill'
              }`}>
                {navTabs.map(tab => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-[18px] text-[10px] font-medium transition-all duration-200 min-h-[46px] active:scale-95 ${
                        isActive
                          ? isDark
                            ? 'liquid-glass-active-tab'
                            : 'liquid-glass-light-active-tab'
                          : isDark
                          ? 'text-[#A89EA3]'
                          : 'text-[#71666B]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mb-0.5 ${isActive ? 'text-white' : isDark ? 'text-[#998D92]' : 'text-[#71666B]'}`} />
                      <span className="truncate max-w-full">{tab.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
