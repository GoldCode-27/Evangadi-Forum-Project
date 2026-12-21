import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QuestionCard from '../../components/QuestionCard/QuestionCard';
import { questionService } from '../../services/question.service.js';
import styles from './Dashboard.module.css';

export function Dashboard() {
  const [questions, setQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const loadQuestions = async () => {
      setIsLoading(true);
      setError('');

      try {
        const results = await questionService.getQuestions();
        if (isCurrent) setQuestions(results);
      } catch (requestError) {
        if (isCurrent) {
          setError(
            requestError?.response?.data?.message ||
              requestError?.message ||
              'Unable to load questions. Please try again.',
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
    <section className={styles.page} aria-labelledby="dashboard-title">
      <header className={styles.header}>
        <div>
          <h1 id="dashboard-title">Community Questions</h1>
          <p>Recent questions from the Evangadi community.</p>
        </div>
        <Link className={styles.askLink} to="/questions/ask">
          Ask a question
        </Link>
      </header>

      {isLoading ? (
        <p className={styles.status} role="status">
          Loading questions…
        </p>
      ) : error ? (
        <div className={styles.message} role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRetryCount(count => count + 1)}>
            Try again
          </button>
        </div>
      ) : questions.length === 0 ? (
        <div className={styles.message}>
          <h2>No questions have been posted yet</h2>
          <p>Start the conversation by asking the first question.</p>
          <Link className={styles.askLink} to="/questions/ask">
            Ask a question
          </Link>
        </div>
      ) : (
        <div className={styles.list}>
          {questions.map(question => (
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

export default Dashboard;
