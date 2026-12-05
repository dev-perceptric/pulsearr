// PulseARR B7: the latest "what changed" note on the homepage, under the SaaS metrics.
import classNames from 'classnames';
import React from 'react';
import { Link } from 'react-router-dom';
import { AiMarkdown } from '../AiAssistant/AiMarkdown';
import { longMonth } from '../PulseMetrics/format';
import mstyles from '../PulseMetrics/PulseMetrics.module.scss';
import styles from './WhatChanged.module.scss';
import { usePulseAnalystNotes } from '@/hooks/query/pulse-analyst';

export function HomepageNote() {
  const { data } = usePulseAnalystNotes();
  const note = data?.notes[0];
  if (!note) return null;
  return (
    <div className={classNames(mstyles.root, mstyles.section)}>
      <div className={classNames(mstyles.card, styles.homeCard)}>
        <div className={styles.noteHead}>
          <span className={styles.cardTitle}>
            What changed in {longMonth(note.month)}
          </span>
          <span className={mstyles.spacer} />
          <Link to="/what-changed">See the numbers</Link>
        </div>
        <div className={styles.homeText}>
          <AiMarkdown>{note.note}</AiMarkdown>
        </div>
      </div>
    </div>
  );
}
