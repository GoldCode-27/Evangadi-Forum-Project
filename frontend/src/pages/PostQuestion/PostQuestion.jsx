
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { questionService } from '../../services/question.service.js';
import styles from './PostQuestion.module.css';

function PostQuestion() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    content: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCoaching, setIsCoaching] = useState(false);
  const [coachFeedback, setCoachFeedback] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function validateForm() {
    if (formData.title.trim().length < 5) {
      setError('Title must be at least 5 characters long.');
      return false;
    }

    if (formData.content.trim().length < 10) {
      setError('Question content must be at least 10 characters long.');
      return false;
    }

    return true;
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    setError('');
    setSuccess('');
  }

  async function handleGetFeedback() {
    setError('');
    setSuccess('');

    if (!validateForm()) return;

    try {
      setIsCoaching(true);

      const response =
        await questionService.generateQuestionDraftCoach(formData);

      const tips = response.data?.tips || response.tips || [];

      setCoachFeedback(tips);
    } catch (err) {
      setError(err.message || 'Unable to generate AI feedback.');
    } finally {
      setIsCoaching(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);

      await questionService.createQuestion(formData);

      setSuccess('Question created successfully!');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to create question.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.container}>
      <div className={styles.formWrapper}>
        <h1>Ask a Question</h1>
        <p className={styles.description}>
          Share your question with the Evangadi community.
        </p>

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label htmlFor="title">Question Title</label>
            <input
              id="title"
              name="title"
              type="text"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter your question title"
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="content">Question Details</label>
            <textarea
              id="content"
              name="content"
              value={formData.content}
              onChange={handleChange}
              placeholder="Explain your question in detail..."
              rows={7}
            />
          </div>

          {error && <p className={styles.error}>{error}</p>}
          {success && <p className={styles.success}>{success}</p>}

          <div className={styles.actions}>
            <button
              type="button"
              onClick={handleGetFeedback}
              disabled={isCoaching || isSubmitting}
            >
              {isCoaching ? 'Getting Feedback...' : 'Get AI Feedback'}
            </button>

            <button
              type="submit"
              disabled={isSubmitting || isCoaching}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Question'}
            </button>
          </div>
        </form>

        {coachFeedback.length > 0 && (
          <section className={styles.feedback}>
            <h2>AI Feedback</h2>
            <ul>
              {coachFeedback.map((tip, index) => (
                <li key={index}>{tip}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

export default PostQuestion;
