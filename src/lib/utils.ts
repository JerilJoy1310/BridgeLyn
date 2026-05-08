export const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>, name?: string) => {
  const target = e.currentTarget;
  const fallback = name 
    ? `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`
    : 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop';
  
  if (target.src !== fallback) {
    target.src = fallback;
  }
};
