export default function AboutPage() {
  return (
    <div className="min-h-screen bg-neutral-950 pt-28 px-4 pb-12">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black text-white mb-4">About BloodBank</h1>
          <p className="text-neutral-400 text-lg leading-relaxed">
            A modern, open-source blood bank management system designed to bridge the gap between donors and recipients.
          </p>
        </div>

        <div className="space-y-6">
          {[
            {
              title: "Our Mission",
              icon: "🎯",
              content: "We aim to make blood donation management seamless, transparent, and accessible. By connecting donors, recipients, and hospitals on a single platform, we help save lives every day.",
            },
            {
              title: "Technology",
              icon: "⚙️",
              content: "Built with React, TypeScript, Python Flask, and Firebase Firestore. The system uses JWT authentication with secure httpOnly cookies, bcrypt password hashing, and role-based access control.",
            },
            {
              title: "Blood Types",
              icon: "🩸",
              content: "We support all 8 blood types: A+, A−, B+, B−, AB+, AB−, O+, and O−. Our inventory system tracks units in real time and updates automatically when donations are approved or requests are fulfilled.",
            },
            {
              title: "Developer",
              icon: "👨‍💻",
              content: "Built by Rishi Raj as a BTech project. Open to contributions and improvements. Check the README for setup instructions.",
            },
          ].map((section) => (
            <div key={section.title} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">{section.icon}</span>
                <h2 className="text-lg font-bold text-white">{section.title}</h2>
              </div>
              <p className="text-neutral-400 leading-relaxed">{section.content}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
