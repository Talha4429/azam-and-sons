export default function ServerUnreachable({
  detail,
}: {
  detail?: string;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-mist px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-red-200 bg-white p-6 text-center shadow-sm">
        <h1 className="font-heading text-xl font-bold text-navy">
          Cannot reach the server
        </h1>
        <p className="mt-2 text-sm text-steel">
          {detail ||
            "The backend service is currently unavailable. Please try again shortly."}
        </p>
      </div>
    </div>
  );
}
