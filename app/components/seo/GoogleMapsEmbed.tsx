interface GoogleMapsEmbedProps {
  query: string;
  title?: string;
}

export default function GoogleMapsEmbed({
  query,
  title = "EcoExplores office location on Google Maps",
}: GoogleMapsEmbedProps) {
  const encodedQuery = encodeURIComponent(query);
  const src = `https://maps.google.com/maps?q=${encodedQuery}&t=&z=13&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="w-full aspect-[4/3] md:aspect-video">
      <iframe
        src={src}
        title={title}
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
    </div>
  );
}
