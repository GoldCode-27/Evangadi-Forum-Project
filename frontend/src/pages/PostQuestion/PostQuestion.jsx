
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { questionService } from '../../services/question.service.js';
import styles from './PostQuestion.module.css';

function getErrorMessage(error, fallback) {
  const backendMessage =
    error?.response?.data?.msg || error?.response?.data?.message;
  if (typeof backendMessage === 'string') return backendMessage;
  if (Array.isArray(backendMessage)) return backendMessage.join('. ');
  return error?.message || fallback;
}

function PostQuestion() {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCoaching, setIsCoaching] = useState(false);
  const [coachFeedback, setCoachFeedback] = useState([]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [published, setPublished] = useState(false);
  const [createdQuestionHash, setCreatedQuestionHash] = useState('');

  function validateForm() {
    const newErrors = {};

    if (formData.title.trim().length < 5) {
      newErrors.title = 'Question title must be at least 5 characters';
    }

    if (formData.title.trim().length > 255) {
      newErrors.title = 'Question title must be at most 255 characters';
    }

    if (formData.content.trim().length < 10) {
      newErrors.content = 'Question content must be at least 10 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: '',
    }));

    setError('');
  }

  function insertFormatting(before, after = before) {
    const textarea = document.getElementById('content');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = formData.content.slice(start, end);

    const updated =
      formData.content.slice(0, start) +
      before +
      selected +
      after +
      formData.content.slice(end);

    setFormData((previous) => ({
      ...previous,
      content: updated,
    }));

    textarea.focus();
  }

  async function handleGetFeedback() {
    setError('');

    if (!validateForm()) return;

    try {
      setIsCoaching(true);

      const result =
        await questionService.generateQuestionDraftCoach(formData);
      setCoachFeedback(result.tips);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to generate AI suggestions.'));
    } finally {
      setIsCoaching(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);

      const response = await questionService.createQuestion({
        title: formData.title.trim(),
        content: formData.content.trim(),
      });
      const questionHash = response?.data?.questionHash;
      if (
        typeof questionHash !== 'string' ||
        !/^[a-f0-9]{16}$/i.test(questionHash)
      ) {
        throw new Error(
          'Question was submitted, but the server did not return its link.',
        );
      }

      setCreatedQuestionHash(questionHash);
      setPublished(true);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to post question. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (published) {
    return (
      <div className={styles.container}>
        <div className={styles.successCard}>
          <div className={styles.successIcon}>✓</div>
          <h2>Thread published</h2>
          <p>
            Your post has been submitted successfully.
            You can now share it with the Evangadi community.
          </p>
          <div className={styles.successActions}>
            <Link to={`/questions/${createdQuestionHash}`}>
              View your question
            </Link>
            <Link to="/dashboard">
              Back to Dashboard
            </Link>
            <button
              type="button"
              onClick={() => {
                setPublished(false);
                setFormData({ title: '', content: '' });
                setCoachFeedback([]);
                setCreatedQuestionHash('');
              }}
            >
              Ask Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.pageHeader}>
        <span>ASK THE COHORT</span>
        <h1>Publish to the forum</h1>
        <p>
          Public threads help the whole cohort. Write as if a classmate
          will debug your issue tomorrow. They only know what you put
          on the page.
        </p>
      </header>

      <section className={styles.guidelines}>
        <h2>Write questions people can answer in one pass</h2>
        <p>
          Mentors volunteer their time. Give them runnable context,
          expected vs actual behavior, and a tight scope.
        </p>

        <h3>Checklist before you post</h3>
        <ul>
          <li><strong>Title as a headline</strong> that states the symptom and tech stack.</li>
          <li><strong>Repro steps</strong> numbered, with environment details when needed.</li>
          <li><strong>Minimal code</strong> in code blocks; trim unrelated lines.</li>
          <li><strong>Exact errors</strong> copied verbatim, including stack traces.</li>
        </ul>

        <h3>Validation rules (enforced by the form)</h3>
        <ul>
          <li><strong>Title length:</strong> Must be between 5 and 255 characters.</li>
          <li><strong>Body length:</strong> Must contain a minimum of 10 characters.</li>
          <li><strong>Single topic:</strong> Split unrelated bugs into separate threads.</li>
        </ul>
      </section>

      <form className={styles.formCard} onSubmit={handleSubmit}>
        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <div className={styles.formGroup}>
          <label htmlFor="title">Title</label>
          <small>Be specific and imagine you're asking a question to another person.</small>
          <input
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. How do I handle state management using Context API in React?"
            maxLength={255}
            className={errors.title ? styles.invalid : ''}
          />
          {errors.title && <span className={styles.fieldError}>{errors.title}</span>}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="content">What are the details of your problem?</label>
          <small>Introduce the problem and expand on what you put in the title. Minimum 10 characters.</small>

          <div className={styles.editor}>
            <div className={styles.toolbar}>
              <button type="button" onClick={() => insertFormatting('**')} title="Bold">
                <strong>B</strong>
              </button>
              <button type="button" onClick={() => insertFormatting('*')} title="Italic">
                <em>I</em>
              </button>
              <button type="button" onClick={() => insertFormatting('`')} title="Code">
                {'</>'}
              </button>
              <button type="button" onClick={() => insertFormatting('[', '](url)')} title="Link">
                ↗
              </button>
              <span>{formData.content.length} characters</span>
            </div>

            <textarea
              id="content"
              name="content"
              value={formData.content}
              onChange={handleChange}
              placeholder="Include all the information someone would need to answer your question... You can use Markdown to format your code!"
              className={errors.content ? styles.invalid : ''}
            />
          </div>

          {errors.content && (
            <span className={styles.fieldError}>{errors.content}</span>
          )}
        </div>

        <div className={styles.aiSection}>
          <button
            type="button"
            onClick={handleGetFeedback}
            disabled={isCoaching || isSubmitting}
          >
            {isCoaching ? 'Getting suggestions...' : '✧ AI suggestions'}
          </button>
          <small>Suggestions only. You still choose what to post.</small>
        </div>

        {coachFeedback.length > 0 && (
          <section className={styles.feedback}>
            <h2>AI Suggestions</h2>
            <ul>
              {coachFeedback.map((tip, index) => (
                <li key={index}>{tip}</li>
              ))}
            </ul>
          </section>
        )}

        <div className={styles.formFooter}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={() => {
              setFormData({ title: '', content: '' });
              setCoachFeedback([]);
              setErrors({});
              setError('');
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={isSubmitting || isCoaching}
          >
            {isSubmitting ? 'Posting...' : 'Post Question  ➤'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default PostQuestion;
