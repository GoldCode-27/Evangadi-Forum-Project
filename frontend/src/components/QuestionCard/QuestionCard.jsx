import { Link } from 'react-router-dom';
import styles from './QuestionCard.module.css';

function formatDate(value) {
  if (!value) return '';

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString();
}

export default function QuestionCard({ question }) {
  const authorName =
    [question.author?.firstName, question.author?.lastName]
      .filter(Boolean)
      .join(' ') || 'Anonymous';
  const date = formatDate(question.createdAt);
  const parsedAnswerCount = Number(question.answerCount ?? 0);
  const answerCount = Number.isFinite(parsedAnswerCount)
    ? parsedAnswerCount
    : 0;

  return (
    <article className={styles.card}>
      <h2 className={styles.title}>
        {question.questionHash ? (
          <Link to={`/questions/${question.questionHash}`}>
            {question.title}
          </Link>
        ) : (
          question.title
        )}
      </h2>
      {question.content && <p className={styles.content}>{question.content}</p>}
      <div className={styles.metadata}>
        <span>Asked by {authorName}</span>
        {date && <time dateTime={question.createdAt}>{date}</time>}
        <span>
          {answerCount} {answerCount === 1 ? 'answer' : 'answers'}
        </span>
      </div>
    </article>
  );
}
