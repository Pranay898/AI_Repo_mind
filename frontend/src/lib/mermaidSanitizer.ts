/**
 * Sanitizes and normalizes dynamically generated Mermaid diagrams (architecture topologies,
 * domain/ER diagrams, component flows, and sequence diagrams) so they conform to Mermaid v12
 * grammar without losing nodes, relationships, or labels.
 */

const FLOWCHART_RESERVED_IDS = new Set([
  'end',
  'subgraph',
  'graph',
  'flowchart',
  'style',
  'class',
  'classDef',
  'click',
  'default',
  'linkStyle',
  'direction',
]);

function makeSafeIdentifier(raw: string, prefix = 'SG'): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return `${prefix}_Group`;
  const candidate = /^[a-zA-Z_]/.test(cleaned) ? cleaned : `${prefix}_${cleaned}`;
  return FLOWCHART_RESERVED_IDS.has(candidate.toLowerCase()) ? `${prefix}_${candidate}` : candidate;
}

function escapeQuotedLabel(raw: string): string {
  const trimmed = raw
    .replace(/^"+|"+$/g, '')
    .replace(/\\n/g, '<br/>')
    .replace(/"/g, "'")
    .replace(/#/g, '&#35;')
    .trim();
  return trimmed || 'Node';
}

/**
 * Quotes node shape labels on a single flowchart line so characters like (), /, :, \n, commas,
 * or brackets inside labels never trigger Mermaid lexer errors.
 */
function quoteFlowchartNodeShapes(line: string): string {
  let out = '';
  let i = 0;
  const n = line.length;

  const isIdChar = (ch: string) => /[a-zA-Z0-9_.-]/.test(ch);

  while (i < n) {
    // Preserve edge labels |...| separately
    if (line[i] === '|') {
      const closePipe = line.indexOf('|', i + 1);
      if (closePipe > i) {
        const inner = line.slice(i + 1, closePipe).trim();
        if (!inner) {
          out += '||';
        } else if (inner.startsWith('"') && inner.endsWith('"') && inner.length >= 2) {
          out += `|"${escapeQuotedLabel(inner.slice(1, -1))}"|`;
        } else if (/[()[\]{}"<>;&:#\\]/.test(inner)) {
          out += `|"${escapeQuotedLabel(inner)}"|`;
        } else {
          out += `|${inner}|`;
        }
        i = closePipe + 1;
        continue;
      }
    }

    // Check if an identifier starts here followed immediately by a shape opener
    if (isIdChar(line[i])) {
      let idEnd = i;
      while (idEnd < n && isIdChar(line[idEnd])) idEnd++;
      const rawId = line.slice(i, idEnd);
      const rest = line.slice(idEnd);

      // Determine shape delimiters (order matters: two-char delimiters before one-char)
      const shapes: Array<[string, string]> = [
        ['([', '])'],
        ['[(', ')]'],
        ['[[', ']]'],
        ['{{', '}}'],
        ['((', '))'],
        ['[', ']'],
        ['(', ')'],
        ['{', '}'],
      ];

      let matchedShape: [string, string] | null = null;
      for (const s of shapes) {
        if (rest.startsWith(s[0])) {
          matchedShape = s;
          break;
        }
      }

      if (matchedShape && rawId !== 'subgraph') {
        const [open, close] = matchedShape;
        const contentStart = idEnd + open.length;
        const closeIdx = findMatchingClose(line, contentStart, open, close);
        if (closeIdx !== -1) {
          const rawLabel = line.slice(contentStart, closeIdx).trim();
          const safeId = FLOWCHART_RESERVED_IDS.has(rawId.toLowerCase())
            ? `node_${rawId}`
            : rawId.replace(/[.:]/g, '_');
          const safeLabel = escapeQuotedLabel(rawLabel || rawId);
          out += `${safeId}${open}"${safeLabel}"${close}`;
          i = closeIdx + close.length;
          continue;
        }
      }
    }

    out += line[i];
    i++;
  }

  return out;
}

function findMatchingClose(str: string, start: number, open: string, close: string): number {
  const openCh = open[open.length - 1];
  const closeCh = close[0];
  let depth = 1;
  let inQuotes = false;

  for (let i = start; i < str.length; i++) {
    const ch = str[i];
    if (ch === '"' && str[i - 1] !== '\\') {
      inQuotes = !inQuotes;
      continue;
    }
    if (inQuotes) continue;

    if (close.length === 2) {
      if (str.slice(i, i + 2) === close && depth === 1) {
        return i;
      }
    }
    if (ch === openCh && openCh !== closeCh) {
      depth++;
    } else if (ch === closeCh) {
      depth--;
      if (depth === 0) {
        // If 2-char close, verify second character matches
        if (close.length === 2 && str[i + 1] !== close[1]) {
          depth = 1;
          continue;
        }
        return i;
      }
    }
  }
  return -1;
}

/**
 * Replaces legacy neon/dark GitDiagram classDef palette with Soft Burgundy & warm neutral tones
 * so architecture topologies harmonize with the Soft Burgundy Liquid Glass UI.
 */
function harmonizeClassDefs(line: string, isDark?: boolean): string {
  const trimmed = line.trim();
  if (!trimmed.startsWith('classDef ')) return line;

  const match = trimmed.match(/^classDef\s+([a-zA-Z0-9_-]+)\s+(.+)$/);
  if (!match) return line;
  const [, name] = match;

  if (isDark) {
    const darkMap: Record<string, string> = {
      clientFill: 'fill:#261E22,stroke:#C49AA6,stroke-width:1.5px,color:#F5EFF1;',
      entryFill: 'fill:#2B2125,stroke:#A77D87,stroke-width:1.5px,color:#F5EFF1;',
      viewFill: 'fill:#241F22,stroke:#9E7B86,stroke-width:1.5px,color:#EDE6E9;',
      coreFill: 'fill:#2E2126,stroke:#B88995,stroke-width:1.5px,color:#F7F2F4;',
      dataFill: 'fill:#252022,stroke:#8E7E84,stroke-width:1.5px,color:#EAE3E6;',
      dbFill: 'fill:#332228,stroke:#C49AA6,stroke-width:1.5px,color:#F7F2F4;',
      aiFill: 'fill:#362229,stroke:#D1A3B0,stroke-width:1.5px,color:#FBF6F8;',
    };
    if (darkMap[name]) return `    classDef ${name} ${darkMap[name]}`;
  } else {
    const lightMap: Record<string, string> = {
      clientFill: 'fill:#F0E6E9,stroke:#895C68,stroke-width:1.5px,color:#30282C;',
      entryFill: 'fill:#FFFFFF,stroke:#895C68,stroke-width:1.5px,color:#30282C;',
      viewFill: 'fill:#F6EEF0,stroke:#A77D87,stroke-width:1.5px,color:#30282C;',
      coreFill: 'fill:#FFFFFF,stroke:#A77D87,stroke-width:1.5px,color:#30282C;',
      dataFill: 'fill:#F7F5F5,stroke:#CFC2C6,stroke-width:1.5px,color:#30282C;',
      dbFill: 'fill:#F0E6E9,stroke:#895C68,stroke-width:1.5px,color:#30282C;',
      aiFill: 'fill:#F6EEF0,stroke:#895C68,stroke-width:1.5px,color:#30282C;',
    };
    if (lightMap[name]) return `    classDef ${name} ${lightMap[name]}`;
  }
  return line;
}

function sanitizeFlowchart(code: string, isDark?: boolean): string {
  const rawLines = code.split(/\r?\n/);
  const subgraphMap = new Map<string, string>(); // original title -> safe ID
  const usedIds = new Set<string>();

  // Pass 1: Normalize `subgraph` headers and record multi-word subgraph titles -> safe IDs
  const pass1Lines = rawLines.map((line, idx) => {
    if (idx === 0) return line.trim();
    const indentMatch = line.match(/^(\s*)/);
    const indent = indentMatch ? indentMatch[1] : '';
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith('%%')) return line;

    if (/^subgraph\b/i.test(trimmed)) {
      const rest = trimmed.replace(/^subgraph\s+/i, '').trim();

      // Already `ID ["Label"]` or `ID [Label]`
      const bracketMatch = rest.match(/^([a-zA-Z_][a-zA-Z0-9_-]*)\s*\[\s*(.*?)\s*\]$/);
      if (bracketMatch) {
        const [, id, label] = bracketMatch;
        const cleanLabel = escapeQuotedLabel(label);
        usedIds.add(id);
        subgraphMap.set(cleanLabel, id);
        return `${indent}subgraph ${id} ["${cleanLabel}"]`;
      }

      // Quoted `subgraph "Domain Model"` or bare `subgraph Domain Model`
      const unquotedTitle = rest.replace(/^"+|"+$/g, '').trim();
      if (!unquotedTitle) {
        const fallbackId = `SG_${idx}`;
        return `${indent}subgraph ${fallbackId} ["Group"]`;
      }

      // Single valid identifier without spaces/special chars: keep ID, add clean label
      if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(unquotedTitle) && !FLOWCHART_RESERVED_IDS.has(unquotedTitle.toLowerCase())) {
        usedIds.add(unquotedTitle);
        return `${indent}subgraph ${unquotedTitle}`;
      }

      let safeId = makeSafeIdentifier(unquotedTitle, 'SG');
      let suffix = 2;
      while (usedIds.has(safeId)) {
        safeId = `${makeSafeIdentifier(unquotedTitle, 'SG')}_${suffix++}`;
      }
      usedIds.add(safeId);
      subgraphMap.set(unquotedTitle, safeId);
      return `${indent}subgraph ${safeId} ["${escapeQuotedLabel(unquotedTitle)}"]`;
    }

    return line;
  });

  // Sort subgraph titles longest-first so longer phrases match before substrings
  const sortedSubgraphs = Array.from(subgraphMap.entries()).sort((a, b) => b[0].length - a[0].length);

  // Pass 2: Normalize edges, subgraph references, node shapes, reserved IDs, and classDefs
  const arrowPattern = /(<-->|o--o|x--x|<-\.->|==>|-\.->|-->|---|-\.-|==|--o|--x)/;

  const pass2Lines = pass1Lines.map((line, idx) => {
    if (idx === 0) return line;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('%%') || /^subgraph\b/i.test(trimmed) || trimmed === 'end') {
      return line;
    }

    if (trimmed.startsWith('classDef ')) {
      return harmonizeClassDefs(line, isDark);
    }
    if (/^(style|class|linkStyle|click|direction)\b/.test(trimmed)) {
      return line;
    }

    let working = line;

    // Replace references to multi-word subgraph titles on edge lines (e.g. `Controllers -.-> Domain Model`)
    if (arrowPattern.test(working) && sortedSubgraphs.length > 0) {
      for (const [title, safeId] of sortedSubgraphs) {
        const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Quoted reference: `"Domain Model"` -> safeId (when not inside [...] node brackets)
        working = working.replace(
          new RegExp(`(^|-->|-\\.->|==>|---|\\|\\s*)"${escaped}"(?=\\s*(?:$|-->|-\\.->|==>|---))`, 'g'),
          `$1 ${safeId}`
        );
        // Bare multi-word reference at start or end of arrow segment
        working = working.replace(
          new RegExp(`(^\\s*)${escaped}(?=\\s*(?:<-->|<-\\.->|==>|-->|-\\.->|---|--o|--x))`, 'g'),
          `$1${safeId}`
        );
        working = working.replace(
          new RegExp(`((?:<-->|<-\\.->|==>|-->|-\\.->|---|--o|--x)(?:\\s*\\|[^|]*\\|)?\\s*)${escaped}(?=\\s*(?:$|:::|<-->|<-\\.->|==>|-->|-\\.->|---))`, 'g'),
          `$1${safeId}`
        );
      }
    }

    // Drop broken `null` edge endpoints if any upstream map returned null
    if (/\bnull\b/.test(working) && arrowPattern.test(working)) {
      const parts = working.split(arrowPattern);
      if (parts.some(p => p.trim() === 'null')) {
        return '';
      }
    }

    // Quote node shapes so special chars (), /, \n, commas inside labels never fail
    working = quoteFlowchartNodeShapes(working);

    // Fix bare node IDs containing dots/colons on edge endpoints (e.g. `api.server --> db:main`)
    if (arrowPattern.test(working)) {
      working = working.replace(
        /(^|\s|-->|-\.->|==>|---|\|)\s*([a-zA-Z_][a-zA-Z0-9_.:-]*[.:][a-zA-Z0-9_.:-]*)(?=\s*(?:$|:::|-->|-\.->|==>|---|\|))/g,
        (_m, pre, id) => `${pre} ${id.replace(/[.:]/g, '_')}`
      );
    }

    return working;
  });

  return pass2Lines.filter(l => l !== '').join('\n');
}

function sanitizeErDiagram(code: string): string {
  const lines = code.split(/\r?\n/);
  let inEntityBlock = false;

  const out = lines.map((line, idx) => {
    const trimmed = line.trim();
    if (idx === 0 || !trimmed || trimmed.startsWith('%%')) return line;

    // Entity block close
    if (trimmed === '}') {
      inEntityBlock = false;
      return line;
    }

    // Entity block open: `EntityName {` or `"Entity-Name" {`
    const openMatch = trimmed.match(/^([a-zA-Z0-9_."-]+)\s*\{\s*$/);
    if (openMatch && !trimmed.includes('--') && !trimmed.includes('..')) {
      inEntityBlock = true;
      const rawEntity = openMatch[1].replace(/^"+|"+$/g, '');
      const safeEntity = /^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(rawEntity)
        ? rawEntity
        : `"${rawEntity.replace(/"/g, '')}"`;
      return `    ${safeEntity} {`;
    }

    if (inEntityBlock) {
      // Attribute line inside `{ ... }`: `type name [PK|FK|UK] ["comment"]`
      let attr = trimmed.replace(/;$/, '').trim();
      if (!attr) return '';

      // Extract optional trailing quoted comment
      let comment = '';
      const commentMatch = attr.match(/"([^"]*)"\s*$/);
      if (commentMatch) {
        comment = `"${commentMatch[1]}"`;
        attr = attr.slice(0, commentMatch.index).trim();
      }

      // Normalize generic/parameterized types before whitespace splitting:
      // e.g. `Map<String, Object>` -> `Map~String_Object~`, `decimal(10, 2)` -> `decimal_10_2`
      attr = attr.replace(/<([^>]+)>/g, (_m, inner) => `~${inner.replace(/[\s,<>]+/g, '_')}~`);
      attr = attr.replace(/\(([^)]+)\)/g, (_m, inner) => `_${inner.replace(/[\s,()]+/g, '_')}`);
      attr = attr.replace(/\[\]/g, '_array');

      const tokens = attr.split(/\s+/).filter(Boolean);
      if (tokens.length < 2) {
        return `        string ${makeSafeIdentifier(tokens[0] || 'field', 'attr')}`;
      }

      const rawType = tokens[0].replace(/[^a-zA-Z0-9_~-]/g, '_') || 'string';
      const rawName = tokens[1].replace(/[^a-zA-Z0-9_-]/g, '_') || 'field';
      const restTokens = tokens.slice(2);

      const validKeys: string[] = [];
      const extraNotes: string[] = [];
      for (const tok of restTokens) {
        const subParts = tok.split(',').map(s => s.trim()).filter(Boolean);
        for (const sp of subParts) {
          const upper = sp.toUpperCase();
          if (upper === 'PK' || upper === 'FK' || upper === 'UK') {
            if (!validKeys.includes(upper)) validKeys.push(upper);
          } else {
            extraNotes.push(sp.replace(/"/g, "'"));
          }
        }
      }

      const keyPart = validKeys.length > 0 ? ` ${validKeys.join(', ')}` : '';
      const finalComment = comment
        ? ` ${comment}`
        : extraNotes.length > 0
        ? ` "${extraNotes.join(' ')}"`
        : '';

      return `        ${rawType} ${rawName}${keyPart}${finalComment}`;
    }

    // Relationship line: `Entity1 ||--o{ Entity2 : label`
    const relMatch = trimmed.match(/^(\S+)\s+([|o}{]+(?:--|\.\.)[|o}{]+)\s+(\S+)\s*:\s*(.*)$/);
    if (relMatch) {
      const [, e1Raw, card, e2Raw, labelRaw] = relMatch;
      const fixEntity = (e: string) => {
        const clean = e.replace(/^"+|"+$/g, '');
        return /^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(clean) ? clean : `"${clean.replace(/"/g, '')}"`;
      };
      const cleanLabel = labelRaw.trim().replace(/^"+|"+$/g, '').replace(/"/g, "'") || 'relates';
      const formattedLabel = /^[a-zA-Z0-9_]+$/.test(cleanLabel) ? cleanLabel : `"${cleanLabel}"`;
      return `    ${fixEntity(e1Raw)} ${card} ${fixEntity(e2Raw)} : ${formattedLabel}`;
    }

    return line;
  });

  return out.filter(l => l !== '').join('\n');
}

export function sanitizeMermaid(rawCode: string, isDark?: boolean): string {
  if (!rawCode) return '';

  // Strip accidental markdown code fences if included
  let code = rawCode
    .trim()
    .replace(/^```(?:mermaid)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!code) return '';

  const firstLine = code.split(/\r?\n/)[0].trim();

  if (/^(flowchart|graph)\b/i.test(firstLine)) {
    // Normalize bare `flowchart` without direction
    if (/^flowchart$/i.test(firstLine)) {
      code = code.replace(/^flowchart/i, 'flowchart TB');
    } else if (/^graph$/i.test(firstLine)) {
      code = code.replace(/^graph/i, 'flowchart TB');
    }
    return sanitizeFlowchart(code, isDark);
  }

  if (/^erDiagram\b/i.test(firstLine)) {
    return sanitizeErDiagram(code);
  }

  return code;
}
