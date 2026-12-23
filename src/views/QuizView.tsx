import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Copy, RotateCcw, XCircle } from 'lucide-react';
import type { QuizQuestion, QuizResult, ViewRoute } from '../types';
import { apiRequest } from '../utils/api';
import { formatINR } from '../utils/format';

interface QuizViewProps {
  token: string | null;
  onCouponEarned: (code: string) => void;
  onNavigate: (route: ViewRoute) => void;
}

export function QuizView({ token, onCouponEarned, onNavigate }: QuizViewProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<QuizResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ questions: QuizQuestion[] }>('/api/quiz/questions')
      .then((res) => setQuestions(res.questions))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load quiz.'))
      .finally(() => setLoading(false));
  }, []);

  const answeredCount = Object.keys(answers).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  const handleSubmit = async () => {
    if (!allAnswered) return;
    setSubmitting(true);
    setError('');
    try {
      const payload: Record<string, number> = {};
      for (const q of questions) {
        payload[String(q.id)] = answers[q.id];
      }
      const res = await apiRequest<QuizResult>('/api/quiz/submit', {
        method: 'POST',
        body: { answers: payload },
        token,
      });
      setResult(res);
      onCouponEarned(res.coupon_code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setResult(null);
    setError('');
    setCopied(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#665053]">
        Loading bridal heritage quiz…
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-[#5C111E] text-[#FAF7F2] p-8 sm:p-10 mb-8 border border-[#3F0B14]">
        <p className="text-xs font-medium text-[#D4AF63] mb-1">
          Heritage Knowledge Reward
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
          South Indian Bridal Jewellery Quiz
        </h1>
        <p className="text-sm text-[#F1EAE0]/90 mt-2 max-w-2xl leading-relaxed">
          Answer all {questions.length} multiple-choice questions on temple goldsmithing,
          gemstones, and bridal ornaments. Your score generates an instant single-use
          discount coupon redeemable at checkout.
        </p>
        <div className="mt-5 pt-4 border-t border-[#7A1E2E] flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#D4AF63]">
          <span>8/8 · 20% off</span>
          <span>6–7/8 · 15% off</span>
          <span>4–5/8 · 10% off</span>
          <span>0–3/8 · 5% off</span>
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-[#FDF2F2] border border-[#C98A8A] text-[#5C111E] px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {result ? (
        <div className="space-y-8">
          <div className="bg-white border border-[#E6DDD0] p-8 text-center space-y-5">
            <Award className="w-11 h-11 text-[#B08332] mx-auto" strokeWidth={1.35} />
            <div>
              <p className="text-xs font-medium text-[#B08332] mb-1">Quiz Completed</p>
              <h2 className="font-display text-4xl font-semibold text-[#231416] tabular-nums">
                You scored {result.score} out of {result.total_questions}
              </h2>
            </div>
            <p className="text-sm text-[#665053]">
              Congratulations! You have unlocked a{' '}
              <strong className="text-[#5C111E]">{result.discount_percent}% discount coupon</strong>
              {result.coupon
                ? ` on orders of ${formatINR(result.coupon.min_order_amount)} or more.`
                : '.'}
            </p>

            <div className="inline-flex flex-wrap items-center justify-center gap-3 bg-[#F5ECD8] border border-[#B08332] px-6 py-4">
              <span className="font-mono text-xl font-bold tracking-wider text-[#5C111E] tabular-nums">
                {result.coupon_code}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(result.coupon_code)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
            </div>

            {!token && (
              <p className="text-xs text-[#665053]">
                This coupon code is ready to use directly at checkout. Sign in next time to
                save earned coupons in your Account history.
              </p>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('checkout')}
                className="px-6 py-3 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] cursor-pointer"
              >
                Apply Coupon at Checkout
              </button>
              <button
                type="button"
                onClick={() => onNavigate('collections')}
                className="px-6 py-3 text-sm font-semibold border border-[#E6DDD0] text-[#231416] hover:border-[#5C111E] cursor-pointer"
              >
                Browse Jewellery
              </button>
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-1.5 px-5 py-3 text-sm font-medium text-[#665053] hover:text-[#5C111E] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retake Quiz</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#231416]">
              Answer Review
            </h3>
            {questions.map((q, idx) => {
              const detail = result.details?.find((d) => d.question_id === q.id);
              const isCorrect = detail?.is_correct ?? false;
              return (
                <div key={q.id} className="bg-white border border-[#E6DDD0] p-5 space-y-2">
                  <div className="flex items-start gap-2.5">
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[#9B1C1C] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-xs text-[#665053]">
                        Question {idx + 1} · {q.topic}
                      </p>
                      <h4 className="font-medium text-[#231416] mt-0.5">{q.question}</h4>
                      {detail && (
                        <p className="text-xs text-[#5C111E] mt-1.5">
                          Correct answer:{' '}
                          <strong>{q.options[detail.correct_index]}</strong>
                        </p>
                      )}
                      {detail?.explanation && (
                        <p className="text-xs text-[#665053] mt-1 leading-relaxed">
                          {detail.explanation}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs text-[#665053] px-1">
            <span className="tabular-nums">
              {answeredCount} of {questions.length} answered
            </span>
            <span>All answers are graded securely on the server</span>
          </div>

          {questions.map((q, idx) => (
            <fieldset
              key={q.id}
              className="bg-white border border-[#E6DDD0] p-6 space-y-4"
            >
              <legend className="sr-only">{q.question}</legend>
              <div>
                <p className="text-xs text-[#B08332] font-medium mb-1">
                  {String(idx + 1).padStart(2, '0')}. {q.topic}
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#231416] leading-snug">
                  {q.question}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === optIdx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`text-left px-4 py-3 text-sm border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F5ECD8] border-[#5C111E] text-[#5C111E] font-semibold'
                          : 'bg-[#FAF7F2] border-[#E6DDD0] text-[#231416] hover:border-[#B08332]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border border-[#E6DDD0] p-6">
            <p className="text-sm text-[#665053]">
              {allAnswered
                ? 'Ready to calculate your score and generate your coupon.'
                : `Please answer ${questions.length - answeredCount} more question(s) to unlock your reward.`}
            </p>
            <button
              type="button"
              disabled={!allAnswered || submitting}
              onClick={handleSubmit}
              className="px-7 py-3 text-sm font-semibold bg-[#5C111E] text-[#FAF7F2] hover:bg-[#3F0B14] disabled:bg-[#E6DDD0] disabled:text-[#665053] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {submitting ? 'Grading Quiz…' : 'Submit & Reveal Coupon'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
