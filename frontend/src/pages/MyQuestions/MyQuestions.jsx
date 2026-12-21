import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QuestionCard from '../../components/QuestionCard/QuestionCard';
import { questionService } from '../../services/question.service.js';
import styles from './MyQuestions.module.css';

export default function MyQuestions() {
  const [myQuestions, setMyQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const loadQuestions = async () => {
      setIsLoading(true);
      setError('');

      try {
        const questions = await questionService.getQuestions({ mine: true });
        if (isCurrent) setMyQuestions(questions);
      } catch (requestError) {
        if (isCurrent) {
          setError(
            requestError?.response?.data?.message ||
              requestError?.message ||
              'Unable to load your questions. Please try again.',
          );
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    loadQuestions();

    return () => {
      isCurrent = false;
    };
  }, [retryCount]);

  return (
    <section className={styles.page} aria-labelledby="my-questions-title">
      <header className={styles.header}>
        <h1 id="my-questions-title">My Questions</h1>
        <p>Questions you have shared with the community.</p>
      </header>

      {isLoading ? (
        <p className={styles.status} role="status">
          Loading your questions…
        </p>
      ) : error ? (
        <div className={styles.error} role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRetryCount(count => count + 1)}>
            Try again
          </button>
        </div>
      ) : myQuestions.length === 0 ? (
        <div className={styles.empty}>
          <h2>You haven’t asked a question yet</h2>
          <p>Ask your first question and get help from the community.</p>
          <Link to="/questions/ask">Ask a question</Link>
        </div>
      ) : (
        <div className={styles.list}>
          {myQuestions.map(question => (
            <QuestionCard
              key={question.questionHash || question.id}
              question={question}
            />
          ))}
        </div>
      )}
    </section>
  );
}
