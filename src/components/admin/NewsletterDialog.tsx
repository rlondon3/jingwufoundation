import React, { useState, useEffect } from 'react';
import { X, Mail, Send, CheckCircle, AlertTriangle } from 'lucide-react';
import newsService, { NewsItem } from '../../services/newsService';
import ScheduleControl from '../common/ScheduleControl';

interface NewsletterDialogProps {
  news: NewsItem;
  onClose: () => void;
  // Called after the article is published or emailed, to refresh the list
  onChanged: () => void;
}

const errorMessage = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

const NewsletterDialog: React.FC<NewsletterDialogProps> = ({ news, onClose, onChanged }) => {
  const [previewHtml, setPreviewHtml] = useState('');
  const [audience, setAudience] = useState<{ count: number; members: number; buyers: number; email_configured: boolean } | null>(null);
  const [testEmail, setTestEmail] = useState('admin@jingwupai.org');
  const [sendingTest, setSendingTest] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [justSent, setJustSent] = useState(false);
  const [published, setPublished] = useState(news.status === 'published');
  const [publishing, setPublishing] = useState(false);

  const alreadySent = Boolean(news.newsletter_sent_at) || justSent;

  // Publish (and email) at a set time instead of now
  const [scheduled, setScheduled] = useState({ at: news.scheduled_at ?? null, email: Boolean(news.scheduled_email) });
  const [emailLater, setEmailLater] = useState(true);
  // Once published, a schedule is only for the email
  const laterEmails = !alreadySent && (published || emailLater);
  const canSchedule = !justSent && (!alreadySent || !published);
  const scheduleWhat = (email: boolean) =>
    email ? (published ? 'Emails subscribers' : 'Publishes and emails subscribers') : 'Publishes';

  const schedule = async (at: string) => {
    const r = await newsService.schedule(news.id, at, laterEmails);
    setScheduled({ at: r.scheduled_at, email: r.scheduled_email });
    setNotice(null);
    onChanged();
  };
  const unschedule = async () => {
    await newsService.unschedule(news.id);
    setScheduled({ at: null, email: false });
    onChanged();
  };

  const publish = async () => {
    await newsService.updateNewsStatus(news.id, 'published');
    setPublished(true);
    onChanged();
  };

  const handlePublishOnly = async () => {
    setPublishing(true);
    setNotice(null);
    try {
      await publish();
      setNotice({ type: 'success', text: 'Published to the site. No email was sent.' });
    } catch (error) {
      setNotice({ type: 'error', text: errorMessage(error, 'Failed to publish.') });
    } finally {
      setPublishing(false);
    }
  };

  useEffect(() => {
    newsService
      .getNewsletterPreview(news.id)
      .then(setPreviewHtml)
      .catch(() => setNotice({ type: 'error', text: 'Could not load the email preview.' }));
    newsService
      .getNewsletterAudience()
      .then(setAudience)
      .catch(() => setAudience(null));
  }, [news.id]);

  const handleSendTest = async () => {
    setSendingTest(true);
    setNotice(null);
    try {
      const result = await newsService.sendNewsletterTest(news.id, testEmail);
      setNotice({ type: 'success', text: result.message });
    } catch (error) {
      setNotice({ type: 'error', text: errorMessage(error, 'Failed to send test email.') });
    } finally {
      setSendingTest(false);
    }
  };

  // Drafts are published at the same moment they're emailed
  const handleSendAll = async () => {
    setSending(true);
    setNotice(null);
    try {
      if (!published) {
        await publish();
      }
    } catch (error) {
      setNotice({ type: 'error', text: errorMessage(error, 'Failed to publish.') });
      setSending(false);
      return;
    }
    try {
      const result = await newsService.sendNewsletter(news.id);
      setNotice({
        type: 'success',
        text: `Sending to ${result.recipient_count} subscribers. This continues in the background, so you can close this window.`,
      });
      setConfirming(false);
      setJustSent(true);
      onChanged();
    } catch (error) {
      setNotice({
        type: 'error',
        text: `${published ? '' : 'Published, but the email was not sent: '}${errorMessage(
          error,
          'Failed to send newsletter.'
        )}`,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
      <div className='bg-white rounded-lg w-full max-w-3xl max-h-[92vh] flex flex-col'>
        <div className='flex items-center justify-between p-4 border-b border-gray-200'>
          <div className='flex items-center gap-2 min-w-0'>
            <Mail className='w-5 h-5 text-secondary-500 flex-shrink-0' />
            <h2 className='text-lg font-semibold truncate'>Send as newsletter</h2>
          </div>
          <button onClick={onClose} className='text-gray-400 hover:text-gray-600'>
            <X className='w-5 h-5' />
          </button>
        </div>

        {!published && (
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2 bg-amber-50 border-b border-amber-100 text-sm text-amber-800'>
            <span>
              <strong>Draft:</strong> not on the site yet. It's published when you send it.
            </span>
            <button
              onClick={handlePublishOnly}
              disabled={publishing || sending}
              className='self-start sm:self-auto px-3 py-1 border border-amber-300 rounded-lg hover:bg-amber-100 transition-colors disabled:opacity-50'
            >
              {publishing ? 'Publishing…' : 'Publish without emailing'}
            </button>
          </div>
        )}

        <div className='flex-1 overflow-hidden bg-gray-100 min-h-[300px]'>
          {previewHtml ? (
            <iframe
              title='Newsletter preview'
              srcDoc={previewHtml}
              sandbox=''
              className='w-full h-full min-h-[50vh] border-0'
            />
          ) : (
            <div className='flex items-center justify-center h-full py-24 text-sm text-gray-500'>
              Loading preview…
            </div>
          )}
        </div>

        <div className='p-4 border-t border-gray-200 space-y-3'>
          {notice && (
            <div
              className={`flex items-start gap-2 text-sm rounded-lg px-3 py-2 ${
                notice.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {notice.type === 'success' ? (
                <CheckCircle className='w-4 h-4 mt-0.5 flex-shrink-0' />
              ) : (
                <AlertTriangle className='w-4 h-4 mt-0.5 flex-shrink-0' />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {audience && !audience.email_configured && (
            <p className='text-sm text-red-600'>
              Email isn't configured on the server yet, so nothing can be sent.
            </p>
          )}

          <div className='flex flex-col sm:flex-row gap-2'>
            <input
              type='email'
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              className='flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent'
              placeholder='Send a test to…'
            />
            <button
              onClick={handleSendTest}
              disabled={sendingTest || !testEmail}
              className='flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors disabled:opacity-50'
            >
              <Send className='w-4 h-4' />
              {sendingTest ? 'Sending…' : 'Send test'}
            </button>
          </div>

          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-gray-100'>
            <p className='text-sm text-gray-600'>
              {justSent
                ? ' '
                : alreadySent
                ? `Already emailed to ${news.newsletter_recipient_count ?? 'all'} subscribers on ${new Date(
                    news.newsletter_sent_at as string
                  ).toLocaleDateString()}.`
                : audience
                ? `${audience.count} subscribers will receive this (${audience.members} members, ${audience.buyers} shop buyers and website sign-ups).`
                : ' '}
            </p>
            {!alreadySent &&
              (confirming ? (
                <div className='flex gap-2'>
                  <button
                    onClick={() => setConfirming(false)}
                    disabled={sending}
                    className='px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg'
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSendAll}
                    disabled={sending}
                    className='px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50'
                  >
                    {sending
                      ? 'Starting…'
                      : `Yes, ${published ? '' : 'publish and '}email ${audience?.count ?? ''} subscribers`}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirming(true)}
                  disabled={!audience?.email_configured || publishing}
                  className='px-4 py-2 text-sm bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors disabled:opacity-50'
                >
                  {published ? 'Send to all subscribers' : 'Publish & send to all subscribers'}
                </button>
              ))}
          </div>

          {canSchedule && (
            <div className='pt-2 border-t border-gray-100'>
              <p className='text-sm font-medium text-gray-700 mb-1'>{scheduled.at ? 'Scheduled' : 'Or later'}</p>
              <ScheduleControl
                scheduledAt={scheduled.at}
                what={scheduleWhat(scheduled.at ? scheduled.email : laterEmails)}
                onSchedule={schedule}
                onCancel={unschedule}
                disabled={sending || publishing || (laterEmails && !audience?.email_configured)}
              >
                {!published && !alreadySent && (
                  <label className='inline-flex items-center gap-1.5 text-gray-700'>
                    <input type='checkbox' checked={emailLater} onChange={(e) => setEmailLater(e.target.checked)} />
                    and email subscribers
                  </label>
                )}
              </ScheduleControl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewsletterDialog;
