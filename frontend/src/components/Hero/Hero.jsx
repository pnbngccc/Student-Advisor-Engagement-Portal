export default function Hero({
  title,
  subtitle,
  background,
  height = "320px",
}) {
  return (
    <section
      className="d-flex align-items-center text-white position-relative"
      style={{
        height,
        background: background
          ? `url(${background}) center/cover no-repeat`
          : "linear-gradient(120deg,#007bff,#00c6ff)",
      }}
    >
      
      {background && (
        <div
          className="position-absolute top-0 start-0 w-100 h-100"
          style={{ background: "rgba(0,0,0,0.45)" }}
        />
      )}

      <div className="container position-relative text-center">
        <h1 className="fw-bold display-5 mb-3">{title}</h1>
        {subtitle && <p className="lead opacity-75">{subtitle}</p>}
      </div>
    </section>
  );
}
