import React, { useState } from 'react';
import { User, Bell, Shield, ChevronRight, BookOpen, Eye, EyeOff } from 'lucide-react';
import ProfileEditor from '../components/settings/ProfileEditor';
import communityData from '../data/community.json';
import coursesData from '../data/courses.json';

const SettingsPage = () => {
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [showSecuritySettings, setShowSecuritySettings] = useState(false);
  const [courseSubject, setCourseSubject] = useState('');
  const [subjectExperience, setSubjectExperience] = useState('');
  const [requestReason, setRequestReason] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [allowMessages, setAllowMessages] = useState(true);

  // Get the correct user from community data
  const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');
  const user = communityData.students.find(s => s.email === currentUser.email);
  
  const [privacySettings, setPrivacySettings] = useState(
    user?.privacy || {
      profile: 'public',
      progress: 'public',
      courses: 'public'
    }
  );

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Course request submitted:', { 
      courseSubject,
      requestReason,
      subjectExperience
    });
    setShowRequestModal(false);
    setCourseSubject('');
    setRequestReason('');
    setSubjectExperience('');
  };

  const handleProfileSave = (updates: any) => {
    console.log('Profile updates:', updates);
    setShowProfileEditor(false);
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters long');
      return;
    }

    console.log('Password updated');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const togglePrivacySetting = (setting: keyof typeof privacySettings) => {
    setPrivacySettings(prev => ({
      ...prev,
      [setting]: prev[setting] === 'public' ? 'private' : 'public'
    }));
    console.log('Privacy setting updated:', { setting, value: privacySettings[setting] === 'public' ? 'private' : 'public' });
  };

  return (
    <div className="p-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-8">Settings</h1>

        <div className="space-y-6">
          {/* Account Settings */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">Account Settings</h2>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex items-center gap-4">
                <img
                  src={user?.avatar || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=100&h=100"}
                  alt="Profile"
                  className="w-16 h-16 rounded-full object-cover"
                />
                <div>
                  <h3 className="font-medium">{user?.name}</h3>
                  <p className="text-sm text-gray-500">{user?.email}</p>
                </div>
              </div>
            </div>
            <div className="border-t border-gray-200">
              <button
                onClick={() => setShowProfileEditor(true)}
                className="w-full p-4 text-left hover:bg-gray-50 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-gray-400" />
                  <span>Edit Profile Information</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              <button 
                onClick={() => setShowSecuritySettings(true)}
                className="w-full p-4 text-left hover:bg-gray-50 flex items-center justify-between border-t border-gray-200"
              >
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-gray-400" />
                  <span>Security & Privacy Settings</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
            </div>
          </div>

          {/* Security & Privacy Settings Modal */}
          {showSecuritySettings && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg w-full max-w-xl max-h-[80vh] overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-gray-200">
                  <h2 className="text-lg font-semibold">Security & Privacy Settings</h2>
                  <button
                    onClick={() => setShowSecuritySettings(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-4 space-y-6 overflow-y-auto">
                  {user?.role !== 'admin' && (
                    <div>
                      <h3 className="font-medium mb-4">Privacy Controls</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">Profile Visibility</p>
                            <p className="text-sm text-gray-500">Control who can see your profile</p>
                          </div>
                          <button
                            onClick={() => togglePrivacySetting('profile')}
                            className="flex items-center gap-2 text-gray-600"
                          >
                            {privacySettings.profile === 'public' ? (
                              <>
                                <Eye className="w-5 h-5" />
                                <span>Public</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-5 h-5" />
                                <span>Private</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">Progress Visibility</p>
                            <p className="text-sm text-gray-500">Control who can see your course progress</p>
                          </div>
                          <button
                            onClick={() => togglePrivacySetting('progress')}
                            className="flex items-center gap-2 text-gray-600"
                          >
                            {privacySettings.progress === 'public' ? (
                              <>
                                <Eye className="w-5 h-5" />
                                <span>Public</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-5 h-5" />
                                <span>Private</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">Enrolled Courses Visibility</p>
                            <p className="text-sm text-gray-500">Control who can see your enrolled courses</p>
                          </div>
                          <button
                            onClick={() => togglePrivacySetting('courses')}
                            className="flex items-center gap-2 text-gray-600"
                          >
                            {privacySettings.courses === 'public' ? (
                              <>
                                <Eye className="w-5 h-5" />
                                <span>Public</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-5 h-5" />
                                <span>Private</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between border-t border-gray-200 pt-4">
                          <div>
                            <p className="font-medium">Allow Messages</p>
                            <p className="text-sm text-gray-500">Allow other users to send you messages</p>
                          </div>
                          <button
                            onClick={() => setAllowMessages(!allowMessages)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              allowMessages ? 'bg-secondary-500' : 'bg-gray-200'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                allowMessages ? 'translate-x-6' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-gray-200">
                    <h3 className="font-medium mb-4">Change Password</h3>
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Current Password
                        </label>
                        <input
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          New Password
                        </label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                          required
                        />
                      </div>
                      {passwordError && (
                        <p className="text-red-500 text-sm">{passwordError}</p>
                      )}
                      <button
                        type="submit"
                        className="w-full px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors"
                      >
                        Update Password
                      </button>
                    </form>
                  </div>
                </div>

                <div className="p-4 border-t border-gray-200">
                  <button
                    onClick={() => setShowSecuritySettings(false)}
                    className="w-full px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Notifications */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">Notifications</h2>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5" />
                  <span>Email Notifications</span>
                </div>
                <button
                  onClick={() => setEmailNotifications(!emailNotifications)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    emailNotifications ? 'bg-secondary-500' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      emailNotifications ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Course Requests - Only show for students */}
          {user?.role !== 'admin' && (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="p-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold">Course Requests</h2>
              </div>
              <div className="p-4">
                <button
                  onClick={() => setShowRequestModal(true)}
                  className="flex items-center gap-2 text-secondary-500 hover:text-secondary-600"
                >
                  <BookOpen className="w-5 h-5" />
                  <span>Request New Course Access</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Course Request Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg w-full max-w-md">
              <div className="p-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold">Request Course Access</h2>
              </div>
              <form onSubmit={handleRequestSubmit} className="p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Course Subject
                  </label>
                  <input
                    type="text"
                    value={courseSubject}
                    onChange={(e) => setCourseSubject(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    placeholder="e.g., Wing Chun, Tai Chi, etc."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Experience with Subject
                  </label>
                  <textarea
                    value={subjectExperience}
                    onChange={(e) => setSubjectExperience(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    rows={3}
                    placeholder="Describe your previous experience with this martial art..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason for Interest
                  </label>
                  <textarea
                    value={requestReason}
                    onChange={(e) => setRequestReason(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                    rows={3}
                    placeholder="Why are you interested in learning this martial art?"
                    required
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRequestModal(false)}
                    className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors"
                  >
                    Submit Request
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Profile Editor Modal */}
        {showProfileEditor && (
          <ProfileEditor
            user={user}
            onSave={handleProfileSave}
            onClose={() => setShowProfileEditor(false)}
          />
        )}
      </div>
    </div>
  );
};

export default SettingsPage;