import { useRef, useState } from 'react';
import { api } from './api';
import Avatar from './Avatar';

// Crop to a centered square and shrink, so uploads stay small
function resizeImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const min = Math.min(img.width, img.height);
      const sx = (img.width - min) / 2;
      const sy = (img.height - min) / 2;
      canvas.getContext('2d').drawImage(img, sx, sy, min, min, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Could not read that image'));
    img.src = url;
  });
}

export default function Profile({ user, onClose, onSave }) {
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef();

  const pick = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please choose an image file');
    try {
      setAvatar(await resizeImage(file));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const updated = await api('/auth/profile', { method: 'PUT', body: { name, avatar } });
      onSave(updated);
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Your profile</h2>

        <div className="avatar-edit">
          <Avatar src={avatar} name={name} size={110} />
          <button type="button" className="camera" title="Upload photo"
            onClick={() => fileRef.current.click()}>📷</button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
        </div>
        {avatar && (
          <button type="button" className="link" onClick={() => setAvatar('')}>Remove photo</button>
        )}

        <label>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />

        <label>Email</label>
        <input value={user.email} disabled />

        {error && <p className="error">{error}</p>}

        <div className="modal-actions">
          <button className="ghost" onClick={onClose}>Cancel</button>
          <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        </div>
      </div>
    </div>
  );
}