// PulseARR: where Stripe sends the browser back after the Stripe App install (?code&state). Sends the code, the
// state and the nonce this browser kept to the server, then goes to Settings → Stripe.
import { Button, Callout, Intent, Spinner } from '@blueprintjs/core';
import React, { useEffect, useRef, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { Card } from '@/components';
import {
  PULSE_STRIPE_NONCE,
  pulseStripeError,
  usePulseStripeCallback,
} from '@/hooks/query/pulse-stripe';

export function PreferencesStripeConnectCallback() {
  const { search } = useLocation();
  const history = useHistory();
  const finish = usePulseStripeCallback();
  const [problem, setProblem] = useState<string | null>(null);
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    const q = new URLSearchParams(search);
    const code = q.get('code');
    const state = q.get('state');
    const nonce = sessionStorage.getItem(PULSE_STRIPE_NONCE);
    if (q.get('error'))
      return setProblem(
        q.get('error_description') || 'Stripe did not finish the connection.',
      );
    if (!code || !state) return setProblem('Stripe did not send a code back.');
    if (!nonce)
      return setProblem(
        'This connection was started in another browser or tab. Start again from Settings.',
      );
    finish.mutate(
      { code, state, nonce },
      {
        onSuccess: () => {
          sessionStorage.removeItem(PULSE_STRIPE_NONCE);
          history.replace('/preferences/stripe');
        },
        onError: (e) => setProblem(pulseStripeError(e)),
      },
    );
  }, [search, history, finish]);

  return (
    <Card style={{ maxWidth: 720, padding: 24 }}>
      {problem ? (
        <>
          <Callout intent={Intent.DANGER} title="Stripe is not connected">
            {problem}
          </Callout>
          <Button
            style={{ marginTop: 16 }}
            onClick={() => history.replace('/preferences/stripe')}
          >
            Back to Stripe settings
          </Button>
        </>
      ) : (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Spinner size={20} /> Connecting Stripe…
        </div>
      )}
    </Card>
  );
}
