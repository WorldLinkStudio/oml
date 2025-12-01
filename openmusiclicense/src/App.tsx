import { Routes, Route } from "react-router-dom";
import { LicenseFormProvider } from "./context/LicenseFormContext";
import { BotDetectionProvider } from "./context/BotDetectionContext";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { HomePage } from "./pages/HomePage";
import { ExecutionAgreementPage } from "./pages/ExecutionAgreementPage";
import { SimplifiedAgreementPage } from "./pages/SimplifiedAgreementPage";
import { LicenseDisplayPage } from "./pages/LicenseDisplayPage";
import { TermsOfUsePage } from "./pages/TermsOfUsePage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import "./App.css";

function App() {
  return (
    <ErrorBoundary>
      <BotDetectionProvider>
        <LicenseFormProvider>
          <div className="app">
            <Header />
            <main className="main-content">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route
                  path="/execution-agreement"
                  element={<ExecutionAgreementPage />}
                />
                <Route
                  path="/simplified-agreement"
                  element={<SimplifiedAgreementPage />}
                />
                <Route
                  path="/licenses/:licenseType"
                  element={<LicenseDisplayPage />}
                />
                <Route path="/terms" element={<TermsOfUsePage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </LicenseFormProvider>
      </BotDetectionProvider>
    </ErrorBoundary>
  );
}

export default App;
