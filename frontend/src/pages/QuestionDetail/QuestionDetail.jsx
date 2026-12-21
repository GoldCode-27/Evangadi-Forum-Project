import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  Bold,
  Code,
  Italic,
  Link2,
  LoaderCircle,
  MessageSquare,
  Share2,
  Sparkles,
} from "lucide-react";

import { apiClient } from "../../services/core/api.client.js";
import { postAnswer } from "../../services/answer.service.js";
import { authService } from "../../services/auth/auth.service.js";
import { questionService } from "../../services/question.service.js";
import styles from "./QuestionDetail.module.css";

const MIN_ANSWER_LENGTH = 20;

const FIT_LABELS = {
  strong: "Strong fit",
  partial: "Partial fit",
  weak: "Weak fit",
};

// Each person gets one of these, chosen from their name
const AVATAR_COLORS = [
  { bg: "#7dd8e6", fg: "#0f172a" },
  { bg: "#064e3b", fg: "#ffffff" },
  { bg: "#5eead4", fg: "#0f172a" },
  { bg: "#fdba74", fg: "#0f172a" },
];
/* helpers */

const MIN_ANSWER_LENGTH = 20;

const FIT_LABELS = {
  strong: "Strong fit",
  partial: "Partial fit",
  weak: "Weak fit",
};

// Each person gets one of these, chosen from their name
const AVATAR_COLORS = [
  { bg: "#7dd8e6", fg: "#0f172a" },
  { bg: "#064e3b", fg: "#ffffff" },
  { bg: "#5eead4", fg: "#0f172a" },
  { bg: "#fdba74", fg: "#0f172a" },
];
/* helpers */

// Backend field names may differ, so read them defensively
const getUsername = (item) => {
  const a = item?.author;
  return [a?.firstName, a?.lastName].filter(Boolean).join(" ") || "Anonymous";
const getUsername = (item) => {
  const a = item?.author;
  return [a?.firstName, a?.lastName].filter(Boolean).join(" ") || "Anonymous";
};

const getAuthorId = (item) => item?.author?.id;

const getAuthorId = (item) => item?.author?.id;

// "Abebe Kebede" -> "AK"
const getInitials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "?";

// Same name -> same color every time
const getAvatarColor = (name) => {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

// Same name -> same color every time
const getAvatarColor = (name) => {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

// 2026-05-01T... -> "5/1/2026"
const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US");
};

const getRequestError = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

/* small components */

function Avatar({ name }) {
  const { bg, fg } = getAvatarColor(name);
  return (
    <span
      className={styles.avatar}
      style={{ background: bg, color: fg }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

/* the page*/

export default function QuestionDetail() {
  const { questionHash } = useParams();

  /* state */
  /* state */
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [related, setRelated] = useState([]);
  const [related, setRelated] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [copied, setCopied] = useState(false);

  const [answerText, setAnswerText] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [postError, setPostError] = useState("");

  const [isCheckingFit, setIsCheckingFit] = useState(false);
  const [fitResult, setFitResult] = useState(null);
  const [fitError, setFitError] = useState("");

  const answersRef = useRef(null);
  const textareaRef = useRef(null);

  /* fetch question + answers (+ related questions if the backend sends them) */
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      setLoadFailed(false);
      setLoadError("");
      try {
        const result = await questionService.getSingleQuestion(questionHash);
        if (cancelled) return;

        setQuestion(result.question);
        setAnswers(result.answers);

        apiClient
          .get(`/api/questions/${questionHash}/similar`)
          .then((response) => {
            if (!cancelled) setRelated(response.data?.data ?? []);
          })
          .catch(() => {
            if (!cancelled) setRelated([]);
          });
      } catch (error) {
        if (!cancelled) {
          setLoadFailed(true);
          setLoadError(
            getRequestError(error, "Failed to load question details."),
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [questionHash]);

  /* values used by the form */
  const user = authService.getStoredUser();
  const trimmed = answerText.trim();
  const isTooShort = trimmed.length < MIN_ANSWER_LENGTH;
  const isBusy = isPosting || isCheckingFit;
 const isOwnQuestion =
  !!user && !!question &&
  String(getAuthorId(question)) === String(user.id ?? user.userId ?? user._id);

  /* share */
  /* values used by the form */
  const user = authService.getStoredUser();
  const trimmed = answerText.trim();
  const isTooShort = trimmed.length < MIN_ANSWER_LENGTH;
  const isBusy = isPosting || isCheckingFit;
 const isOwnQuestion =
  !!user && !!question &&
  String(getAuthorId(question)) === String(user.id ?? user.userId ?? user._id);

  /* share */
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available: do nothing
    }
  };

  /* typing in the answer box */
  const handleChange = (e) => {
    setAnswerText(e.target.value);
    if (postError) setPostError("");
    if (fitResult) setFitResult(null); // a result only describes the text it checked
  };

  /* toolbar: wrap the selected text in markdown, e.g. **text** */
  const applyFormat = (before, after, placeholder) => {
    const el = textareaRef.current;
    if (!el || isBusy) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = answerText.slice(start, end) || placeholder;

    setAnswerText(
      answerText.slice(0, start) +
        before +
        selected +
        after +
        answerText.slice(end),
    );
    if (fitResult) setFitResult(null);

    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length,
      );
    });
  };

  /* post the answer */
  const handlePostAnswer = async () => {
    if (isOwnQuestion || isTooShort || isBusy) return;

    setIsPosting(true);
    setPostError("");

    try {
      const answer = await postAnswer(question.id, trimmed);
      setAnswers((previous) => [answer, ...previous]);
      setAnswerText("");
      setFitResult(null);
      setFitError("");
    } catch (error) {
      setPostError(getRequestError(error, "Failed to post answer. Please try again."));
    } finally {
      setIsPosting(false);
    }
  };

  /* AI answer fit */
  const handleCheckFit = async () => {
    if (isTooShort || isBusy) return;

    setIsCheckingFit(true);
    setFitError("");
    setFitResult(null);

    try {
      const result = await questionService.assessAnswerFit(
        questionHash,
        trimmed,
      );
      setFitResult(result);
    } catch (error) {
      setFitError(
        getRequestError(error, "Failed to check draft fit. Please try again."),
      );
    } finally {
      setIsCheckingFit(false);
    }
  };

  /* loading and error screens */
  if (isLoading) {
    return (
      <div className={styles.loading} role="status">
        <LoaderCircle className={styles.spinner} size={20} aria-hidden="true" />
        <span>Loading question details…</span>
      </div>
    );
  }

  if (loadFailed || !question) {
    return (
      <div className={styles.errorState} role="alert">
        <p className={styles.errorTitle}>{loadError}</p>
        <Link to="/dashboard" className={styles.primaryLink}>
          Return to Dashboard
        </Link>
      </div>
    );
  }

  /* the page */
  const authorName = getUsername(question);
  /* the page */
  const authorName = getUsername(question);
  const answerCount = answers.length;
  const answerLabel = `${answerCount} ${answerCount === 1 ? "Answer" : "Answers"}`;
  const answerLabel = `${answerCount} ${answerCount === 1 ? "Answer" : "Answers"}`;

  return (
    <div className={styles.page}>
      <Link to="/dashboard" className={styles.back}>
        <ArrowLeft size={16} /> Back to feed
        <ArrowLeft size={16} /> Back to feed
      </Link>

      <div className={styles.layout}>
        {/* Question card */}
        <article className={styles.card}>
          <div className={styles.author}>
            <Avatar name={authorName} />
            <div>
              <p className={styles.authorName}>{authorName}</p>
              <p className={styles.date}>
                Posted {formatDate(question.createdAt)}
              </p>
            </div>
          </div>
      <div className={styles.layout}>
        {/* Question card */}
        <article className={styles.card}>
          <div className={styles.author}>
            <Avatar name={authorName} />
            <div>
              <p className={styles.authorName}>{authorName}</p>
              <p className={styles.date}>
                Posted {formatDate(question.createdAt)}
              </p>
            </div>
          </div>

          <h1 className={styles.title}>{question.title}</h1>
          <h1 className={styles.title}>{question.title}</h1>

          <div className={styles.markdown}>
            <ReactMarkdown>{question.content ?? ""}</ReactMarkdown>
          </div>
          <div className={styles.markdown}>
            <ReactMarkdown>{question.content ?? ""}</ReactMarkdown>
          </div>

          <div className={styles.cardFooter}>
            <button type="button" className={styles.chip} onClick={handleShare}>
              <Share2 size={16} /> {copied ? "Link copied" : "Share"}
            </button>
            <button
              type="button"
              className={styles.chip}
              onClick={() =>
                answersRef.current?.scrollIntoView({ behavior: "smooth" })
              }
            >
              <MessageSquare size={16} /> {answerLabel}
            </button>
          </div>
        </article>

        {/* Related questions: only shown when the backend sends them */}
        {related.length > 0 && (
          <aside className={styles.related} aria-label="Related questions">
            <h2 className={styles.relatedTitle}>Related Questions</h2>
            <ul className={styles.relatedList}>
              {related.map((item, index) => {
                const hash =
                  item.questionHash ?? item.hash ?? item.id ?? item._id;
                return (
                  <li key={hash ?? index} className={styles.relatedCard}>
                    <Link
                      to={`/questions/${hash}`}
                      className={styles.relatedLink}
                    >
                      {item.title}
                    </Link>
                    <div className={styles.relatedMeta}>
                      <span>{getUsername(item)}</span>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}
      </div>

      {/* Community answers */}
      <section
        ref={answersRef}
        className={styles.answers}
        aria-label="Community answers"
      >
        <h2 className={styles.sectionTitle}>
          Community Answers ({answerCount})
        </h2>
          <div className={styles.cardFooter}>
            <button type="button" className={styles.chip} onClick={handleShare}>
              <Share2 size={16} /> {copied ? "Link copied" : "Share"}
            </button>
            <button
              type="button"
              className={styles.chip}
              onClick={() =>
                answersRef.current?.scrollIntoView({ behavior: "smooth" })
              }
            >
              <MessageSquare size={16} /> {answerLabel}
            </button>
          </div>
        </article>

        {/* Related questions: only shown when the backend sends them */}
        {related.length > 0 && (
          <aside className={styles.related} aria-label="Related questions">
            <h2 className={styles.relatedTitle}>Related Questions</h2>
            <ul className={styles.relatedList}>
              {related.map((item, index) => {
                const hash =
                  item.questionHash ?? item.hash ?? item.id ?? item._id;
                return (
                  <li key={hash ?? index} className={styles.relatedCard}>
                    <Link
                      to={`/questions/${hash}`}
                      className={styles.relatedLink}
                    >
                      {item.title}
                    </Link>
                    <div className={styles.relatedMeta}>
                      <span>{getUsername(item)}</span>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}
      </div>

      {/* Community answers */}
      <section
        ref={answersRef}
        className={styles.answers}
        aria-label="Community answers"
      >
        <h2 className={styles.sectionTitle}>
          Community Answers ({answerCount})
        </h2>

        {answerCount === 0 ? (
          <div className={styles.empty}>
            <MessageSquare size={32} strokeWidth={1.5} />
            <p className={styles.emptyTitle}>Be the first to help!</p>
            <p className={styles.emptyText}>
              This question is waiting for an expert like you. Share your
              knowledge and earn reputation points.
            </p>
          </div>
        ) : (
          <ul className={styles.answerList}>
            {answers.map((answer, index) => {
              const name = getUsername(answer);
              return (
                <li
                  key={answer.id ?? answer._id ?? index}
                  className={styles.card}
                >
                  <div className={styles.author}>
                    <Avatar name={name} />
                    <div>
                      <p className={styles.authorName}>{name}</p>
                      <p className={styles.date}>
                        {formatDate(answer.createdAt)}
                      </p>
                    </div>
                  </div>
        {answerCount === 0 ? (
          <div className={styles.empty}>
            <MessageSquare size={32} strokeWidth={1.5} />
            <p className={styles.emptyTitle}>Be the first to help!</p>
            <p className={styles.emptyText}>
              This question is waiting for an expert like you. Share your
              knowledge and earn reputation points.
            </p>
          </div>
        ) : (
          <ul className={styles.answerList}>
            {answers.map((answer, index) => {
              const name = getUsername(answer);
              return (
                <li
                  key={answer.id ?? answer._id ?? index}
                  className={styles.card}
                >
                  <div className={styles.author}>
                    <Avatar name={name} />
                    <div>
                      <p className={styles.authorName}>{name}</p>
                      <p className={styles.date}>
                        {formatDate(answer.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className={styles.markdown}>
                    <ReactMarkdown>{answer.content ?? ""}</ReactMarkdown>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Answer form: hidden on the own question */}
      {!isOwnQuestion && (
        <section
          className={`${styles.card} ${styles.form}`}
          aria-label="Contribute an answer"
        >
          <h2 className={styles.formTitle}>Contribute an answer</h2>

          {postError && (
            <p className={styles.error} role="alert">
              {postError}
            </p>
          )}

          <div className={styles.editor}>
            <div className={styles.toolbar}>
              <div className={styles.toolbarGroup}>
                <button
                  type="button"
                  aria-label="Bold"
                  disabled={isBusy}
                  onClick={() => applyFormat("**", "**", "bold text")}
                >
                  <Bold size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Italic"
                  disabled={isBusy}
                  onClick={() => applyFormat("*", "*", "italic text")}
                >
                  <Italic size={16} />
                </button>
                <span className={styles.toolbarDivider} />
                <button
                  type="button"
                  aria-label="Code"
                  disabled={isBusy}
                  onClick={() => applyFormat("`", "`", "code")}
                >
                  <Code size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Link"
                  disabled={isBusy}
                  onClick={() => applyFormat("[", "](https://)", "link text")}
                >
                  <Link2 size={16} />
                </button>
              </div>
              <span className={styles.counter}>
                {answerText.length} characters
              </span>
            </div>

            <textarea
              ref={textareaRef}
              className={styles.textarea}
              value={answerText}
              onChange={handleChange}
              disabled={isBusy}
              placeholder="Type your answer here... You can use Markdown to format your code!"
              aria-label="Your answer"
            />
          </div>

          <div className={styles.fitRow}>
            <button
              type="button"
              className={styles.fitButton}
              onClick={handleCheckFit}
              disabled={isBusy || isTooShort}
            >
              {isCheckingFit ? (
                <LoaderCircle className={styles.spinner} size={16} aria-hidden="true" />
              ) : (
                <Sparkles size={16} />
              )}
              {isCheckingFit ? "Checking..." : "Check draft fit"}
            </button>
            <span className={styles.hint}>
              Relevance only. Not grading correctness. You need at least{" "}
              {MIN_ANSWER_LENGTH} characters.
            </span>
          </div>

          {fitError && (
            <p className={styles.error} role="alert">
              {fitError}
            </p>
          )}

          {fitResult && (
            <div
              className={`${styles.fit} ${styles[`fit_${fitResult.level}`] ?? ""}`}
              role="status"
            >
              <strong>{FIT_LABELS[fitResult.level] ?? "Answer fit"}</strong>
              {fitResult.note && <p>{fitResult.note}</p>}
            </div>
          )}

          <div className={styles.submitRow}>
            <button
              type="button"
              className={styles.submit}
              onClick={handlePostAnswer}
              disabled={isBusy || isTooShort}
            >
              {isPosting && (
                <LoaderCircle className={styles.spinner} size={16} aria-hidden="true" />
              )}
              {isPosting ? "Posting..." : "Post Your Answer"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
