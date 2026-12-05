import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeMermaid } from './mermaidSanitizer.ts';

test('normalizes multi-word subgraph titles and edge references', () => {
  const input = `flowchart TD
    Controllers[Spring MVC Controllers\\nOwnerController] --> Repositories[JPA Repositories]
    subgraph Domain Model
        BaseEntity --> Owner
    end
    Controllers -.-> Domain Model`;

  const out = sanitizeMermaid(input, false);
  assert.match(out, /subgraph Domain_Model \["Domain Model"\]/);
  assert.match(out, /Controllers -.-> Domain_Model/);
  assert.match(out, /Controllers\["Spring MVC Controllers<br\/>OwnerController"\]/);
});

test('preserves quoted edge labels with parentheses', () => {
  const input = `flowchart LR
    A[Client] -->|"HTTP (REST)"| B[API Gateway]`;
  const out = sanitizeMermaid(input, false);
  assert.match(out, /\|"HTTP \(REST\)"\|/);
});

test('sanitizes erDiagram generic types and multi-word relationship labels', () => {
  const input = `erDiagram
    Owner ||--o{ Pet : has many
    Owner {
        uuid id PK
        List<String> tags
        decimal(10,2) balance
    }`;
  const out = sanitizeMermaid(input, false);
  assert.match(out, /Owner \|\|--o\{ Pet : "has many"/);
  assert.match(out, /List~String~ tags/);
  assert.match(out, /decimal_10_2 balance/);
});

test('harmonizes legacy classDefs to Soft Burgundy palette', () => {
  const input = `flowchart TB
    A["App"]:::entryFill
    classDef entryFill fill:#1e1b4b,stroke:#818cf8,stroke-width:2px,color:#e0e7ff;`;
  const lightOut = sanitizeMermaid(input, false);
  assert.match(lightOut, /stroke:#895C68/);
});
