import { Link } from 'react-router-dom';
import styles from './QuestionCard.module.css';

function formatDate(value) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString();
}

export default function QuestionCard({ question }) {
  const date = formatDate(question.createdAt);
  const parsedAnswerCount = Number(question.answerCount ?? 0);
  const answerCount = Number.isFinite(parsedAnswerCount) ? parsedAnswerCount : 0;
  const questionPath = question.questionHash
    ? `/questions/${question.questionHash}`
    : null;

  return (
    <article className={styles.card}>
      <h2 className={styles.title}>
        {questionPath ? (
          <Link to={questionPath}>{question.title}</Link>
        ) : (
          question.title
        )}
      </h2>
      {question.content && <p className={styles.content}>{question.content}</p>}
      <div className={styles.metadata}>
        {date && (
          <time dateTime={question.createdAt}>
            Asked {date}
          </time>
        )}
        <span>
          {answerCount}{' '}
          {answerCount === 1 ? 'answer' : 'answers'}
        </span>
      </div>
    </article>
  );
}
