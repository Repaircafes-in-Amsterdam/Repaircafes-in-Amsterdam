export default function Video({ src, title }: { src: string; title: string }) {
  return (
    <iframe
      src={src}
      title={title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen;"
      allowFullScreen
      className="aspect-video w-full border-0"
    ></iframe>
  );
}
