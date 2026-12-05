// PulseARR B8: how to connect an AI assistant to the books through MCP, with one of the API keys on this page.
import { Button, Tag } from '@blueprintjs/core';
import React, { useState } from 'react';
import styles from './McpConnectCard.module.scss';
import { Card } from '@/components';

const KEY = 'YOUR_API_KEY';

function Copyable({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // The browser can block the clipboard; the text can still be selected by hand.
    }
  };
  return (
    <div className={styles.block}>
      <div className={styles.blockHead}>
        <span className={styles.label}>{label}</span>
        <Button
          small
          minimal
          icon={copied ? 'tick' : 'duplicate'}
          text={copied ? 'Copied' : 'Copy'}
          onClick={copy}
        />
      </div>
      <pre className={styles.code}>{text}</pre>
    </div>
  );
}

export function McpConnectCard() {
  const url = `${window.location.origin}/api/mcp`;
  const claudeCode = `claude mcp add --transport http pulsearr ${url} --header "Authorization: Bearer ${KEY}"`;
  const config = JSON.stringify(
    {
      mcpServers: {
        pulsearr: {
          type: 'http',
          url,
          headers: { Authorization: `Bearer ${KEY}` },
        },
      },
    },
    null,
    2,
  );
  return (
    <Card className={styles.card}>
      <div className={styles.title}>
        Connect an AI assistant <Tag minimal>MCP</Tag>
      </div>
      <p className={styles.text}>
        AI assistants like Claude can read your books through MCP. They see what
        your role can see, and they can't change anything.
      </p>
      <ol className={styles.steps}>
        <li>Generate an API key on this page and copy it.</li>
        <li>
          Add the server below to your assistant. Put your key where it says{' '}
          <code>{KEY}</code>.
        </li>
      </ol>
      <Copyable label="Server address" text={url} />
      <Copyable label="Claude Code" text={claudeCode} />
      <Copyable label="Other apps (JSON settings)" text={config} />
      <p className={styles.note}>
        Anyone with the key can read your books. Revoke it here when you stop
        using it.
      </p>
    </Card>
  );
}
