
import { useEffect, useState } from 'react';
import { eventAPI, categoryAPI, venueAPI, staffAPI, brandAPI } from '../../api/api';
import Modal from '../../components/Modal';
import Badge, { formatDate } from '../../components/Badge';
import Loading from '../../components/Loading';
import PageHeader from '../../components/admin/PageHeader';
import DataTable from '../../components/admin/DataTable';
import Alert from '../../components/admin/Alert';

const statusOptions = ['draft', 'scheduled', 'published', 'cancelled', 'completed'];

const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');

const getImageUrl = (poster) => {
  if (!poster) return '';
  if (poster.startsWith('http://') || poster.startsWith('https://')) return poster;
  return `${API_ORIGIN}${poster}`;
};

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [venues, setVenues] = useState([]);
  const [staff, setStaff] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [modal, setModal] = useState(false);
  const [rescheduleModal, setRescheduleModal] = useState(null);
  const [detailModal, setDetailModal] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [msg, setMsg] = useState({ type: 'info', text: '' });

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    venue: '',
    organizer: '',
    date: '',
    startTime: '10:00',
    endTime: '12:00',
    expectedAudience: 100,
    priority: 5,
    status: 'draft',
    rules: '',
    isFeatured: false,
  });

  const [rescheduleForm, setRescheduleForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    venue: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [ev, cat, ven, st, br] = await Promise.all([
        eventAPI.list({}),
        categoryAPI.list(true),
        venueAPI.list(),
        staffAPI.list(),
        brandAPI.list(true),
      ]);

      setEvents(ev.data);
      setCategories(cat.data);
      setVenues(ven.data);
      setStaff(st.data);
      setBrands(br.data);
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.message || 'Unable to load events.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const filtered =
    filter === 'all'
      ? events
      : events.filter((e) => e.status === filter);

  const resetImage = () => {
    setImageFile(null);
    setImagePreview('');
  };

  const openEdit = (item = null) => {
    setEditItem(item);
    resetImage();

    if (item) {
      setForm({
        title: item.title || '',
        description: item.description || '',
        category: item.category?._id || '',
        venue: item.venue?._id || '',
        organizer: item.organizer?._id || '',
        date: item.date
          ? new Date(item.date).toISOString().split('T')[0]
          : '',
        startTime: item.startTime || '10:00',
        endTime: item.endTime || '12:00',
        expectedAudience: item.expectedAudience ?? 100,
        priority: item.priority ?? 5,
        status: item.status || 'draft',
        rules: item.rules || '',
        isFeatured: Boolean(item.isFeatured),
      });

      setImagePreview(getImageUrl(item.poster));
    } else {
      setForm({
        title: '',
        description: '',
        category: '',
        venue: '',
        organizer: '',
        date: '',
        startTime: '10:00',
        endTime: '12:00',
        expectedAudience: 100,
        priority: 5,
        status: 'draft',
        rules: '',
        isFeatured: false,
      });
    }

    setModal(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];

    if (!allowedTypes.includes(file.type)) {
      setMsg({
        type: 'error',
        text: 'Please select a JPG, PNG, WEBP or GIF image.',
      });
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMsg({
        type: 'error',
        text: 'Image size must be 5 MB or less.',
      });
      e.target.value = '';
      return;
    }

    if (imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = new FormData();

    Object.entries({
      ...form,
      expectedAudience: Number(form.expectedAudience),
      priority: Number(form.priority),
    }).forEach(([key, value]) => {
      payload.append(key, value);
    });

    if (imageFile) {
      payload.append('poster', imageFile);
    }

    try {
      if (editItem) {
        await eventAPI.update(editItem._id, payload);
      } else {
        await eventAPI.create(payload);
      }

      setModal(false);
      resetImage();
      setMsg({
        type: 'success',
        text: 'Event saved successfully.',
      });

      await load();
    } catch (err) {
        console.error('Event Save Error:', err);
        console.error('Server Response:', err.response?.data);

        setMsg({
          type: 'error',
          text:
            err.response?.data?.message ||
            err.message ||
            'Save failed. Check browser console.',
        });
      }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();

    try {
      await eventAPI.reschedule(rescheduleModal._id, rescheduleForm);
      setRescheduleModal(null);
      setMsg({ type: 'success', text: 'Event rescheduled.' });
      await load();
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.message || 'Rescheduling failed.',
      });
    }
  };

  const stats = [
    { label: 'Total', value: events.length },
    { label: 'Published', value: events.filter((e) => e.status === 'published').length },
    { label: 'Draft', value: events.filter((e) => e.status === 'draft').length },
    { label: 'Featured', value: events.filter((e) => e.isFeatured).length },
    { label: 'Cancelled', value: events.filter((e) => e.status === 'cancelled').length },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Event Management"
        subtitle="Full lifecycle control for festival events"
        breadcrumb="Events & People"
        stats={stats}
        actions={
          <button
            type="button"
            onClick={() => openEdit()}
            className="btn-primary"
          >
            + Create Event
          </button>
        }
      />

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: 'info', text: '' })}
      />

      <div className="flex flex-wrap gap-2">
        {['all', ...statusOptions].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`rounded-lg px-4 py-2 text-sm capitalize ${
              filter === s
                ? 'bg-brand-600 text-white'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <Loading />
      ) : (
        <DataTable
          searchKeys={['title']}
          data={filtered}
          onRowClick={setDetailModal}
          columns={[
            {
              key: 'title',
              label: 'Event',
              sortable: true,
              render: (ev) => (
                <div className="flex items-center gap-3">
                  {ev.poster ? (
                    <img
                      src={getImageUrl(ev.poster)}
                      alt={ev.title}
                      className="h-10 w-14 rounded-md object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-14 items-center justify-center rounded-md bg-slate-800 text-xs text-slate-500">
                      No image
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-white">{ev.title}</p>
                    {ev.isFeatured && (
                      <Badge type="published" className="mt-1">
                        Featured
                      </Badge>
                    )}
                  </div>
                </div>
              ),
            },
            { key: 'category', label: 'Category', render: (ev) => ev.category?.name },
            { key: 'venue', label: 'Venue', render: (ev) => ev.venue?.name || 'TBD' },
            { key: 'date', label: 'Date', sortable: true, render: (ev) => formatDate(ev.date) },
            { key: 'time', label: 'Time', render: (ev) => `${ev.startTime}–${ev.endTime}` },
            { key: 'registrations', label: 'Regs', render: (ev) => ev.registrationCount || 0 },
            { key: 'priority', label: 'Priority', sortable: true },
            { key: 'status', label: 'Status', render: (ev) => <Badge type={ev.status}>{ev.status}</Badge> },
          ]}
          actions={(ev) => (
            <>
              <button type="button" onClick={() => setDetailModal(ev)} className="text-slate-400 text-xs">
                View
              </button>
              <button type="button" onClick={() => openEdit(ev)} className="text-brand-400 text-xs">
                Edit
              </button>
              <button type="button" onClick={() => eventAPI.featured(ev._id).then(load)} className="text-amber-400 text-xs">
                Featured
              </button>
              <button
                type="button"
                onClick={() => {
                  setRescheduleModal(ev);
                  setRescheduleForm({
                    date: ev.date ? new Date(ev.date).toISOString().split('T')[0] : '',
                    startTime: ev.startTime,
                    endTime: ev.endTime,
                    venue: ev.venue?._id || '',
                  });
                }}
                className="text-cyan-400 text-xs"
              >
                Reschedule
              </button>
              {ev.status !== 'cancelled' && (
                <button type="button" onClick={() => eventAPI.cancel(ev._id).then(load)} className="text-orange-400 text-xs">
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (confirm('Delete event?')) eventAPI.remove(ev._id).then(load);
                }}
                className="text-red-400 text-xs"
              >
                Delete
              </button>
            </>
          )}
        />
      )}

      <Modal
        open={modal}
        onClose={() => {
          setModal(false);
          resetImage();
        }}
        title={editItem ? 'Edit Event' : 'Create Event'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm text-slate-400">Title *</label>
            <input
              className="input-field"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm text-slate-400">Description</label>
            <textarea
              className="input-field min-h-[80px]"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm text-slate-400">
              Event Poster / Image
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageChange}
              className="block w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300 file:mr-3 file:rounded-md file:border-0 file:bg-brand-600 file:px-3 file:py-2 file:text-white"
            />
            <p className="mt-1 text-xs text-slate-500">
              JPG, PNG, WEBP or GIF. Maximum size: 5 MB.
            </p>

            {imagePreview && (
              <div className="mt-3">
                <img
                  src={imagePreview}
                  alt="Event poster preview"
                  className="h-48 w-full rounded-xl border border-slate-700 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    resetImage();
                  }}
                  className="mt-2 text-xs text-red-400 hover:text-red-300"
                >
                  Remove selected image
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-400">Category *</label>
            <select
              className="input-field"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              required
            >
              <option value="">Select</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-400">Venue</label>
            <select
              className="input-field"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
            >
              <option value="">Select</option>
              {venues.map((v) => (
                <option key={v._id} value={v._id}>{v.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-400">Organizer</label>
            <select
              className="input-field"
              value={form.organizer}
              onChange={(e) => setForm({ ...form, organizer: e.target.value })}
            >
              <option value="">Select</option>
              {staff.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-400">Date *</label>
            <input
              type="date"
              className="input-field"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-400">Start</label>
            <input
              type="time"
              className="input-field"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-400">End</label>
            <input
              type="time"
              className="input-field"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-400">Expected Audience</label>
            <input
              type="number"
              className="input-field"
              value={form.expectedAudience}
              onChange={(e) => setForm({ ...form, expectedAudience: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-400">Priority (1-10)</label>
            <input
              type="number"
              min="1"
              max="10"
              className="input-field"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-400">Status</label>
            <select
              className="input-field"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            />
            <label className="text-sm text-slate-400">Featured Event</label>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm text-slate-400">Rules</label>
            <textarea
              className="input-field"
              value={form.rules}
              onChange={(e) => setForm({ ...form, rules: e.target.value })}
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setModal(false);
                resetImage();
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Event
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!rescheduleModal}
        onClose={() => setRescheduleModal(null)}
        title="Reschedule Event"
      >
        <form onSubmit={handleReschedule} className="space-y-4">
          <input
            type="date"
            className="input-field"
            value={rescheduleForm.date}
            onChange={(e) => setRescheduleForm({ ...rescheduleForm, date: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="time"
              className="input-field"
              value={rescheduleForm.startTime}
              onChange={(e) => setRescheduleForm({ ...rescheduleForm, startTime: e.target.value })}
            />
            <input
              type="time"
              className="input-field"
              value={rescheduleForm.endTime}
              onChange={(e) => setRescheduleForm({ ...rescheduleForm, endTime: e.target.value })}
            />
          </div>
          <select
            className="input-field"
            value={rescheduleForm.venue}
            onChange={(e) => setRescheduleForm({ ...rescheduleForm, venue: e.target.value })}
          >
            <option value="">Select venue</option>
            {venues.map((v) => (
              <option key={v._id} value={v._id}>{v.name}</option>
            ))}
          </select>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setRescheduleModal(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">Reschedule</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!detailModal}
        onClose={() => setDetailModal(null)}
        title={detailModal?.title}
        size="lg"
      >
        {detailModal && (
          <div className="space-y-4">
            {detailModal.poster && (
              <img
                src={getImageUrl(detailModal.poster)}
                alt={detailModal.title}
                className="max-h-64 w-full rounded-xl object-cover"
              />
            )}

            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                ['Category', detailModal.category?.name],
                ['Venue', detailModal.venue?.name],
                ['Organizer', detailModal.organizer?.name],
                ['Date', formatDate(detailModal.date)],
                ['Time', `${detailModal.startTime} – ${detailModal.endTime}`],
                ['Audience', detailModal.expectedAudience],
                ['Registrations', detailModal.registrationCount],
                ['Priority', detailModal.priority],
                ['Status', detailModal.status],
                ['Featured', detailModal.isFeatured ? 'Yes' : 'No'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-slate-800/40 p-3">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-1 text-white">{value ?? '—'}</dd>
                </div>
              ))}

              <div className="sm:col-span-2 rounded-lg bg-slate-800/40 p-3">
                <dt className="text-xs text-slate-500">Description</dt>
                <dd className="mt-1 text-sm text-slate-300">
                  {detailModal.description || '—'}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
