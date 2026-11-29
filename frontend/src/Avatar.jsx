export default function Avatar({ src, name, size = 40 }) {
  const initials = (name || '?')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (src)
    return <img className="avatar" src={src} alt={name} style={{ width: size, height: size }} />;

  return (
    <div className="avatar initials" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {initials}
    </div>
  );
}