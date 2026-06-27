import { HashRouter as Router, Routes, Route } from "react-router-dom";
import Grade from "@/pages/Grade";
import History from "@/pages/History";
import StudyReport from "@/pages/StudyReport";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Grade />} />
        <Route path="/grade" element={<Grade />} />
        <Route path="/history" element={<History />} />
        <Route path="/study-report" element={<StudyReport />} />
      </Routes>
    </Router>
  );
}
