import React, { useEffect, useState } from "react";
import { BellRing, Link2, Mail, Users, X } from "lucide-react";
import { api, authHeaders } from "../../lib/apiClient";
import { showError, showSuccess } from "../ui/toast";

const MAX_SUBJECT = 120;
const MAX_MESSAGE = 2000;

/**
 * Organiser -> audience announcement (email + push).
 *
 * Shared by events (ticket holders) and contests (entrants): the caller passes
 * the audience path, e.g. `/api/v1/events/<id>` or `/api/v1/contests/<id>`.
 *
 * The real audience size is shown before sending, because a fan-out is
 * irreversible once the queue drains. The send is queued server-side, so this
 * closes as soon as the API accepts it.
 */
export default function MessageParticipantsModal({
  open,
  onClose,
  audiencePath,
  title,
  audienceNoun = "participants",
  token,
}) {
  const [recipients, setRecipients] = useState(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [email, setEmail] = useState(true);
  const [push, setPush] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !audiencePath || !token) return undefined;
    let alive = true;
    setRecipients(null);
    api
      .get(`${audiencePath}/broadcast/recipients`, authHeaders(token))
      .then((res) => {
        if (alive) setRecipients(res?.data?.recipients ?? 0);
      })
      .catch(() => {
        if (alive) setRecipients(null);
      });
    return () => {
      alive = false;
    };
  }, [open, audiencePath, token]);

  useEffect(() => {
    if (!open) {
      setSubject("");
      setMessage("");
      setLink("");
      setEmail(true);
      setPush(true);
      setError("");
      setSending(false);
    }
  }, [open]);

  if (!open) return null;

  const canSend = !!subject.trim() && !!message.trim() && (email || push) && !sending;

  const submit = async () => {
    setError("");
    if (!email && !push) {
      setError("Choose at least one channel.");
      return;
    }
    setSending(true);
    try {
      const res = await api.post(
        `${audiencePath}/broadcast`,
        {
          subject: subject.trim(),
          message: message.trim(),
          link: link.trim() || null,
          channels: { email, push },
        },
        authHeaders(token)
      );
      showSuccess(res?.data?.message || "Sending now.");
      onClose?.();
    } catch (e) {
      const msg = e?.response?.data?.message || "Could not send. Try again.";
      setError(msg);
      showError(msg);
    } finally {
      setSending(false);
    }
  };

  const countLabel =
    recipients === null
      ? `Checking ${audienceNoun}…`
      : `${recipients} ${recipients === 1 ? audienceNoun.replace(/s$/, "") : audienceNoun}`;

  return (
    <div className="tw:fixed tw:inset-0 tw:z-[1000] tw:flex tw:items-end tw:justify-center tw:bg-black/55 tw:sm:items-center tw:sm:p-4">
      <div className="tw:w-full tw:max-w-lg tw:rounded-t-2xl tw:bg-paper tw:p-5 tw:shadow-2xl tw:sm:rounded-2xl">
        <div className="tw:flex tw:items-start tw:justify-between tw:gap-3">
          <div>
            <div className="tw:text-[15px] tw:font-black tw:text-body">
              Message {audienceNoun}
            </div>
            <div className="tw:mt-0.5 tw:text-[12px] tw:font-semibold tw:text-muted">
              {title || ""}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tw:-mr-1 tw:-mt-1 tw:rounded-full tw:p-1.5 tw:text-muted tw:hover:bg-accent-soft tw:hover:text-body"
            aria-label="Close"
          >
            <X className="tw:h-4 tw:w-4" />
          </button>
        </div>

        <div className="tw:mt-3 tw:flex tw:items-center tw:gap-2 tw:rounded-lg tw:bg-accent-soft tw:px-3 tw:py-2">
          <Users className="tw:h-4 tw:w-4 tw:text-accent-deep" />
          <span className="tw:text-[12px] tw:font-bold tw:text-accent-deep">
            {countLabel}
          </span>
        </div>

        <label className="tw:mt-4 tw:block tw:text-[10px] tw:font-bold tw:uppercase tw:tracking-[1.4px] tw:text-muted">
          Subject
        </label>
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value.slice(0, MAX_SUBJECT))}
          placeholder="Doors open in one hour"
          className="tw:mt-1 tw:h-11 tw:w-full tw:rounded-lg tw:border tw:border-hairline tw:bg-paper-raised tw:px-3 tw:text-[13px] tw:font-semibold tw:text-body tw:outline-none tw:focus:border-accent"
        />

        <label className="tw:mt-3 tw:block tw:text-[10px] tw:font-bold tw:uppercase tw:tracking-[1.4px] tw:text-muted">
          Message
        </label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE))}
          rows={4}
          placeholder="Tell them what they need to know."
          className="tw:mt-1 tw:w-full tw:rounded-lg tw:border tw:border-hairline tw:bg-paper-raised tw:p-3 tw:text-[13px] tw:font-medium tw:text-body tw:outline-none tw:focus:border-accent"
        />
        <div className="tw:mt-1 tw:text-right tw:text-[10px] tw:font-semibold tw:text-muted">
          {message.length}/{MAX_MESSAGE}
        </div>

        <label className="tw:mt-2 tw:block tw:text-[10px] tw:font-bold tw:uppercase tw:tracking-[1.4px] tw:text-muted">
          Link (optional)
        </label>
        <div className="tw:mt-1 tw:flex tw:items-center tw:gap-2 tw:rounded-lg tw:border tw:border-hairline tw:bg-paper-raised tw:px-3">
          <Link2 className="tw:h-4 tw:w-4 tw:text-muted" />
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://xilolo.com/..."
            className="tw:h-11 tw:w-full tw:bg-transparent tw:text-[13px] tw:font-semibold tw:text-body tw:outline-none"
          />
        </div>

        <div className="tw:mt-4 tw:flex tw:gap-2">
          <button
            type="button"
            onClick={() => setEmail((v) => !v)}
            className={`tw:flex tw:h-10 tw:flex-1 tw:items-center tw:justify-center tw:gap-2 tw:rounded-lg! tw:border tw:text-[12px] tw:font-bold ${
              email
                ? "tw:border-accent tw:bg-accent-soft tw:text-accent-deep"
                : "tw:border-hairline tw:bg-paper-raised tw:text-muted"
            }`}
          >
            <Mail className="tw:h-4 tw:w-4" />
            Email
          </button>
          <button
            type="button"
            onClick={() => setPush((v) => !v)}
            className={`tw:flex tw:h-10 tw:flex-1 tw:items-center tw:justify-center tw:gap-2 tw:rounded-lg! tw:border tw:text-[12px] tw:font-bold ${
              push
                ? "tw:border-accent tw:bg-accent-soft tw:text-accent-deep"
                : "tw:border-hairline tw:bg-paper-raised tw:text-muted"
            }`}
          >
            <BellRing className="tw:h-4 tw:w-4" />
            Push
          </button>
        </div>

        {error ? (
          <div className="tw:mt-3 tw:rounded-lg tw:bg-red-50 tw:px-3 tw:py-2 tw:text-[12px] tw:font-semibold tw:text-red-700">
            {error}
          </div>
        ) : null}

        <div className="tw:mt-4 tw:flex tw:gap-2">
          <button
            type="button"
            onClick={onClose}
            className="tw:h-11 tw:flex-1 tw:rounded-lg! tw:border tw:border-hairline tw:bg-paper-raised tw:text-[13px] tw:font-bold tw:text-body"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSend}
            onClick={submit}
            className="tw:h-11 tw:flex-[1.4] tw:rounded-lg! tw:bg-accent tw:text-[13px] tw:font-bold tw:text-white tw:disabled:opacity-50"
          >
            {sending ? "Sending…" : recipients !== null ? `Send to ${recipients}` : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}
