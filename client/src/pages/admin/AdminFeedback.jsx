
import { useCallback, useEffect, useState } from 'react';

import { feedbackAPI } from '../../api/api';
import Badge, { formatDate } from '../../components/Badge';
import Loading from '../../components/Loading';
import PageHeader from '../../components/admin/PageHeader';
import DataTable from '../../components/admin/DataTable';
import Alert from '../../components/admin/Alert';
import Modal from '../../components/Modal';

export default function AdminFeedback() {
  const [feedback, setFeedback] = useState([]);
  const [popular, setPopular] = useState([]);

  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const [replyModal, setReplyModal] = useState(null);
  const [reply, setReply] = useState('');

  const [error, setError] = useState('');
  const [msg, setMsg] = useState({
    type: 'info',
    text: '',
  });

  // Load feedback and popular events safely
  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    const [feedbackResult, popularResult] =
      await Promise.allSettled([
        feedbackAPI.list(),
        feedbackAPI.popular(),
      ]);

    // Feedback response
    if (feedbackResult.status === 'fulfilled') {
      const data = feedbackResult.value.data;
      setFeedback(Array.isArray(data) ? data : []);
    } else {
      setFeedback([]);

      setError(
        feedbackResult.reason?.response?.data?.message ||
        'Unable to load feedback. Please try again.'
      );
    }

    // Popular events response
    if (popularResult.status === 'fulfilled') {
      const data = popularResult.value.data;
      setPopular(Array.isArray(data) ? data : []);
    } else {
      setPopular([]);
    }

    setLoading(false);
  }, []);

  // Correct useEffect
  useEffect(() => {
    load();
  }, [load]);

  // Filter feedback
  const filtered =
    filter === 'unreplied'
      ? feedback.filter((f) => !f.adminReply)
      : filter === 'replied'
        ? feedback.filter((f) => f.adminReply)
        : feedback;

  // Average rating
  const avgRating = feedback.length
    ? (
        feedback.reduce(
          (sum, f) => sum + Number(f.rating || 0),
          0
        ) / feedback.length
      ).toFixed(1)
    : '—';

  // Submit admin reply
  const submitReply = async (e) => {
    e.preventDefault();

    if (!replyModal || !reply.trim()) return;

    try {
      await feedbackAPI.reply(replyModal._id, reply.trim());

      setReplyModal(null);
      setReply('');

      setMsg({
        type: 'success',
        text: 'Reply posted successfully.',
      });

      await load();
    } catch (err) {
      setMsg({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Failed to post reply.',
      });
    }
  };

  // Delete feedback
  const deleteFeedback = async (id) => {
    if (!window.confirm('Are you sure you want to delete this feedback?')) {
      return;
    }

    try {
      await feedbackAPI.remove(id);

      setMsg({
        type: 'success',
        text: 'Feedback deleted successfully.',
      });

      await load();
    } catch (err) {
      setMsg({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Failed to delete feedback.',
      });
    }
  };

  return (
    <div className="space-y-6">

      <PageHeader
        title="Feedback Management"
        subtitle="Review ratings and respond to participant feedback"
        breadcrumb="Communication"
        stats={[
          { label: 'Total Reviews', value: feedback.length },
          { label: 'Avg Rating', value: avgRating },
          {
            label: 'Unreplied',
            value: feedback.filter((f) => !f.adminReply).length,
          },
          { label: 'Popular Events', value: popular.length },
        ]}
      />

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() =>
          setMsg({ type: 'info', text: '' })
        }
      />

      {/* Popular Events */}
      {popular.length > 0 && (
        <div className="card">

          <h3 className="mb-4 font-semibold text-white">
            Top Rated Events
          </h3>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            {popular.slice(0, 4).map((p) => (
              <div
                key={p._id?._id || p._id}
                className="rounded-lg bg-slate-800/40 p-3"
              >
                <p className="font-medium text-white">
                  {p._id?.title || 'Event'}
                </p>

                <p className="text-amber-400">
                  ★ {Number(p.avgRating || 0).toFixed(1)}
                  {' '}({p.count || 0} reviews)
                </p>
              </div>
            ))}

          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">

        {['all', 'unreplied', 'replied'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-lg px-4 py-2 text-sm capitalize ${
              filter === f
                ? 'bg-brand-600 text-white'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {f}
          </button>
        ))}

      </div>

      {/* Feedback Table */}
      {loading ? (
        <Loading />
      ) : error ? (

        <div className="card space-y-3">

          <p className="text-red-400">
            {error}
          </p>

          <button
            type="button"
            onClick={load}
            className="btn-primary"
          >
            Retry
          </button>

        </div>

      ) : (

        <DataTable
          data={filtered}
          emptyTitle="No feedback available"
          emptyDescription="User event reviews will appear here after submission."

          columns={[
            {
              key: 'user',
              label: 'User',
              render: (f) => (
                <div>
                  <p className="text-white">
                    {f.user?.name || 'Unknown User'}
                  </p>

                  <p className="text-xs text-slate-500">
                    {f.user?.email || '—'}
                  </p>
                </div>
              ),
            },
            {
              key: 'event',
              label: 'Event',
              render: (f) => f.event?.title || 'Unknown Event',
            },
            {
              key: 'rating',
              label: 'Rating',
              render: (f) => (
                <span className="text-amber-400">
                  {'★'.repeat(
                    Math.min(5, Math.max(0, Number(f.rating) || 0))
                  )}
                </span>
              ),
            },
            {
              key: 'comment',
              label: 'Comment',
              render: (f) => (
                <span className="line-clamp-2">
                  {f.comment || '—'}
                </span>
              ),
            },
            {
              key: 'adminReply',
              label: 'Replied',
              render: (f) => (
                <Badge type={f.adminReply ? 'approved' : 'pending'}>
                  {f.adminReply ? 'Yes' : 'No'}
                </Badge>
              ),
            },
            {
              key: 'createdAt',
              label: 'Date',
              render: (f) => formatDate(f.createdAt),
            },
          ]}

          actions={(f) => (
            <>
              <button
                type="button"
                onClick={() => {
                  setReplyModal(f);
                  setReply(f.adminReply || '');
                }}
                className="text-brand-400 text-xs"
              >
                {f.adminReply ? 'Edit Reply' : 'Reply'}
              </button>

              <button
                type="button"
                onClick={() => deleteFeedback(f._id)}
                className="text-red-400 text-xs"
              >
                Delete
              </button>
            </>
          )}
        />

      )}

      {/* Reply Modal */}
      <Modal
        open={!!replyModal}
        onClose={() => setReplyModal(null)}
        title={`Reply to ${replyModal?.user?.name || 'Participant'}`}
      >

        <p className="mb-3 text-sm text-slate-400">
          "{replyModal?.comment || 'No comment provided'}"
        </p>

        <form onSubmit={submitReply}>

          <textarea
            className="input-field min-h-[100px]"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Write your response..."
            required
          />

          <div className="mt-4 flex justify-end gap-3">

            <button
              type="button"
              onClick={() => setReplyModal(null)}
              className="btn-secondary"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn-primary"
              disabled={!reply.trim()}
            >
              Post Reply
            </button>

          </div>

        </form>

      </Modal>

    </div>
  );
}
