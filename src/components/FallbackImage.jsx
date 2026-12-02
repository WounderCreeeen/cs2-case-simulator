export default function FallbackImage({ src, alt, ...props }) {
  function usePlaceholder(event) {
    const image = event.currentTarget;
    if (image.dataset.fallbackApplied) {
      image.style.visibility = 'hidden';
      return;
    }

    image.dataset.fallbackApplied = 'true';
    image.src = '/images/placeholder.png';
  }

  return <img {...props} src={src} alt={alt} onError={usePlaceholder}/>;
}
