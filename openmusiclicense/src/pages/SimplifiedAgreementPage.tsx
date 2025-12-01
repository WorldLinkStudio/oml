import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";
import { Button } from "../components/ui/Button";
import { SignaturePad } from "../components/SignaturePad";
import "./ExecutionAgreementPage.css";

interface PaymentScheduleItem {
  paymentNumber: number;
  dueDate: string;
  amount: number;
  paid?: boolean;
}

interface SongTitle {
  id: string;
  title: string;
}

export const SimplifiedAgreementPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    agreementDate: new Date().toISOString().split("T")[0],
    producer: "World Link Studio",
    artist: "",
    songTitles: [{ id: crypto.randomUUID(), title: "" }] as SongTitle[],
    paymentPlanTotalAmount: "",
    paymentPlanPerPayment: "",
    paymentPlanFrequency: "Bi-Weekly",
    paymentPlanStartDate: "",
    producerCredit: "Produced by World Link Studio",
    governingLaw: "New York",
    artistFullName: "",
    artistEmail: "",
    artistSignature: "",
    artistInitials: "",
    agreementAccepted: false,
  });

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSongTitleChange = (id: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      songTitles: prev.songTitles.map((song) =>
        song.id === id ? { ...song, title: value } : song
      ),
    }));
  };

  const addSongTitle = () => {
    setFormData((prev) => ({
      ...prev,
      songTitles: [...prev.songTitles, { id: crypto.randomUUID(), title: "" }],
    }));
  };

  const removeSongTitle = (id: string) => {
    if (formData.songTitles.length > 1) {
      setFormData((prev) => ({
        ...prev,
        songTitles: prev.songTitles.filter((song) => song.id !== id),
      }));
    }
  };

  // Helper function to sanitize text (remove underscores)
  const sanitizeText = (text: string): string => {
    if (!text) return "";
    return text.replace(/_+/g, "").trim();
  };

  // Calculate payment schedule
  const calculatePaymentSchedule = (): PaymentScheduleItem[] => {
    if (
      !formData.paymentPlanTotalAmount ||
      !formData.paymentPlanPerPayment ||
      !formData.paymentPlanStartDate
    ) {
      return [];
    }

    const totalAmount = parseFloat(formData.paymentPlanTotalAmount);
    const perPayment = parseFloat(formData.paymentPlanPerPayment);

    if (
      Number.isNaN(totalAmount) ||
      Number.isNaN(perPayment) ||
      totalAmount <= 0 ||
      perPayment <= 0
    ) {
      return [];
    }

    const numPayments = Math.ceil(totalAmount / perPayment);
    const schedule: PaymentScheduleItem[] = [];
    const startDate = new Date(formData.paymentPlanStartDate);

    // Helper function to add time based on frequency
    const addTimeToDate = (date: Date, paymentNum: number): Date => {
      const newDate = new Date(date);
      switch (formData.paymentPlanFrequency) {
        case "Weekly":
          newDate.setDate(newDate.getDate() + paymentNum * 7);
          break;
        case "Bi-Weekly":
          newDate.setDate(newDate.getDate() + paymentNum * 14);
          break;
        case "Monthly":
          newDate.setMonth(newDate.getMonth() + paymentNum);
          break;
        case "Quarterly":
          newDate.setMonth(newDate.getMonth() + paymentNum * 3);
          break;
        case "Semi-Annually":
          newDate.setMonth(newDate.getMonth() + paymentNum * 6);
          break;
        case "Annually":
          newDate.setFullYear(newDate.getFullYear() + paymentNum);
          break;
      }
      return newDate;
    };

    let remainingAmount = totalAmount;

    for (let i = 0; i < numPayments; i++) {
      const isLastPayment = i === numPayments - 1;
      const paymentAmount = isLastPayment
        ? Math.round(remainingAmount * 100) / 100
        : Math.round(perPayment * 100) / 100;

      const dueDate = addTimeToDate(startDate, i);

      schedule.push({
        paymentNumber: i + 1,
        dueDate: dueDate.toLocaleDateString("en-US", {
          year: "numeric",
          month: "numeric",
          day: "numeric",
        }),
        amount: paymentAmount,
      });

      remainingAmount -= paymentAmount;
    }

    return schedule;
  };

  const paymentSchedule = calculatePaymentSchedule();

  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const lineHeight = 7;
    let yPos = margin;

    // Helper function to add text with wrapping and sanitization
    const addText = (text: string, fontSize = 11, isBold = false) => {
      const sanitized = sanitizeText(text);
      doc.setFontSize(fontSize);
      if (isBold) {
        doc.setFont("helvetica", "bold");
      } else {
        doc.setFont("helvetica", "normal");
      }

      const lines = doc.splitTextToSize(sanitized, pageWidth - 2 * margin);
      lines.forEach((line: string) => {
        if (yPos > pageHeight - margin) {
          doc.addPage();
          yPos = margin;
        }
        doc.text(line, margin, yPos);
        yPos += lineHeight;
      });
    };

    const addSection = (title: string) => {
      yPos += 3;
      doc.setDrawColor(0);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 5;
      addText(title, 12, true);
      yPos += 2;
    };

    const addField = (label: string, value: string) => {
      const sanitizedValue = sanitizeText(value);
      if (sanitizedValue) {
        addText(`${label}: ${sanitizedValue}`);
      } else {
        addText(`${label}:`);
      }
    };

    // Title
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("EXCLUSIVE BEAT LEASE", pageWidth / 2, yPos, {
      align: "center",
    });
    yPos += 8;
    doc.text("AGREEMENT", pageWidth / 2, yPos, {
      align: "center",
    });
    yPos += 10;

    // Agreement date and parties
    addText(
      `This Exclusive Beat Lease Agreement ("Agreement") is made on ${
        sanitizeText(formData.agreementDate) || ""
      } by and between:`
    );
    yPos += 3;
    addField("Producer", sanitizeText(formData.producer));
    addField("Artist", sanitizeText(formData.artist));
    yPos += 2;
    addText('Collectively referred to as "the Parties."');
    yPos += 5;

    // Section 1: Purpose
    addSection("1.) Purpose");
    addText(
      "The Artist wishes to acquire rights to use one or more instrumentals/beats produced by the Producer for commercial release. The Producer agrees to grant such rights under the terms outlined herein."
    );
    yPos += 3;

    // Section 2: Song Titles
    addSection("2.) Song Titles");
    addText("The following songs are covered under this Agreement:");
    yPos += 3;

    const validSongTitles = formData.songTitles
      .map((song) => sanitizeText(song.title))
      .filter((title) => title);
    validSongTitles.forEach((title, index) => {
      if (title) {
        addText(`${index + 1}. ${title}`);
      }
    });

    if (validSongTitles.length === 0) {
      addText("(No songs listed)");
    }

    if (validSongTitles.length >= 6) {
      addText("(Attach additional sheet if needed.)");
    }
    yPos += 3;

    // Section 3: Ownership and Rights
    addSection("3.) Ownership and Rights (Exclusive Lease)");
    addText(
      "1. The Producer is and shall remain the sole creator and owner of the master instrumentals and underlying compositions of the Beats."
    );
    yPos += 2;
    addText(
      '2. Upon execution of this Agreement and receipt of full payment, the Artist is granted exclusive rights to use the Beat(s) to record, distribute, and commercially release new songs ("Songs").'
    );
    yPos += 2;
    addText(
      "3. Under this exclusive lease, the Producer agrees not to license, sell, or distribute the same Beat(s) to any other artist, company, or third party."
    );
    yPos += 2;
    addText(
      "4. Both Parties shall be recognized as joint authors of each Song, with ownership split 50% Producer / 50% Artist on all revenues and royalties derived from the Songs."
    );
    yPos += 2;
    addText(
      "5. The Producer retains full copyright ownership of the original Beat(s) and may use them for portfolio, educational, and promotional purposes, provided such use does not commercially compete with the Artist's exclusive use."
    );
    yPos += 2;
    addText(
      "6. If the Artist fails to commercially release the Song within twelve (12) months of this Agreement, the exclusive rights shall automatically revert to the Producer."
    );
    yPos += 2;
    addText(
      "7. The Artist may commercially exploit the Song(s) without further approval from the Producer, provided all payments have been made in full and proper producer credit is given."
    );
    yPos += 3;

    // Section 4: Revenue and Royalties
    addSection("4.) Revenue and Royalties");
    addText(
      "1. Streaming Revenue: All royalties and revenue generated from streaming platforms (Spotify, Apple Music, YouTube, etc.) shall be split 50% Producer / 50% Artist."
    );
    yPos += 2;
    addText(
      "2. Publishing Royalties: The Song's publishing shall be split equally between the Parties (50% to Artist, 50% to Producer)."
    );
    yPos += 2;
    addText(
      "3. Performance Royalties: Both Parties must register their respective shares with their Performance Rights Organizations (PROs), such as ASCAP or BMI."
    );
    yPos += 2;
    addText(
      "4. Mechanical Royalties: Any mechanical income (digital downloads, physical copies, etc.) shall be shared equally between both Parties."
    );
    yPos += 3;

    // Section 5: Payment Plan
    if (paymentSchedule.length > 0) {
      addSection("5.) Payment Plan");

      // Payment schedule table
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      const colX1 = margin + 10;
      const colX2 = margin + 50;
      const colX3 = margin + 110;
      const colX4 = margin + 160;

      // Table header
      if (yPos > pageHeight - margin - 20) {
        doc.addPage();
        yPos = margin;
      }
      doc.text("Payment #", colX1, yPos);
      doc.text("Amount Due", colX2, yPos);
      doc.text("Due Date", colX3, yPos);
      doc.text("Paid (Initials)", colX4, yPos);
      yPos += 6;

      // Table rows
      doc.setFont("helvetica", "normal");
      paymentSchedule.forEach((payment) => {
        if (yPos > pageHeight - margin - 10) {
          doc.addPage();
          yPos = margin;
        }
        doc.text(payment.paymentNumber.toString(), colX1, yPos);
        doc.text(`$${payment.amount.toFixed(2)}`, colX2, yPos);
        doc.text(payment.dueDate, colX3, yPos);
        doc.text("", colX4, yPos); // Empty for initials
        yPos += 6;
      });

      yPos += 2;
      addText(
        "All payments must be made no later than 11:59:59 PM on each listed due date. Failure to complete payment by the stated time may result in suspension of usage rights until the balance is paid in full."
      );
      yPos += 3;
    }

    // Section 6: Producer Credit
    addSection("6. Producer Credit");
    addText(
      `The Producer shall receive full credit on all releases and promotional materials as: "${sanitizeText(
        formData.producerCredit
      )}"`
    );
    yPos += 3;

    // Section 7: Delivery
    addSection("7. Delivery");
    addText(
      "Upon execution of this Agreement and receipt of the initial payment, the Producer will deliver the Beat(s) in WAV and/or MP3 format to the Artist."
    );
    yPos += 3;

    // Section 8: Warranties
    addSection("8. Warranties");
    addText(
      "The Producer warrants that each Beat is original and free of third-party claims. The Artist warrants that their lyrics, vocals, and additional material added are original and free of infringement."
    );
    yPos += 3;

    // Section 9: Term and Termination
    addSection("9. Term and Termination");
    addText(
      "This Agreement remains in effect for the life of each Song unless terminated in writing by both Parties. If either Party breaches this Agreement, the other may terminate and pursue appropriate remedies."
    );
    yPos += 3;

    // Section 10: Governing Law
    addSection("10. Governing Law");
    addText(
      `This Agreement shall be governed by and construed according to the laws of the State of ${
        sanitizeText(formData.governingLaw) || ""
      }.`
    );
    yPos += 3;

    // Section 11: Entire Agreement
    addSection("11. Entire Agreement");
    addText(
      "This document contains the full understanding between both Parties. Any changes must be made in writing and signed by both."
    );
    yPos += 5;

    // Signature section
    addText(
      "* You (ARTIST) are in agreement to enter this legally binding contract by filling the form out below",
      10,
      true
    );
    yPos += 5;

    // Add checkbox for agreement
    const checkboxSize = 5;
    const checkboxX = margin;
    const checkboxY = yPos - 2;

    // Draw checkbox border
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.rect(checkboxX, checkboxY - checkboxSize, checkboxSize, checkboxSize);

    // Draw checkmark if checked
    if (formData.agreementAccepted) {
      doc.setLineWidth(1.5);
      // Draw checkmark (X shape)
      doc.line(
        checkboxX + 0.5,
        checkboxY - checkboxSize + 0.5,
        checkboxX + checkboxSize / 2,
        checkboxY - checkboxSize / 2
      );
      doc.line(
        checkboxX + checkboxSize / 2,
        checkboxY - checkboxSize / 2,
        checkboxX + checkboxSize - 0.5,
        checkboxY - checkboxSize + 0.5
      );
      doc.setLineWidth(0.5);
    }

    // Add checkbox label
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(
      "You hereby agree to the following:",
      checkboxX + checkboxSize + 3,
      checkboxY - 1
    );
    yPos += 6;

    addField("Full Name", sanitizeText(formData.artistFullName));
    addField("Email", sanitizeText(formData.artistEmail));

    // Add signature image if available
    if (formData.artistSignature?.startsWith("data:image")) {
      try {
        const imgWidth = 80;
        const imgHeight = 30;

        if (yPos + imgHeight > pageHeight - margin) {
          doc.addPage();
          yPos = margin;
        }

        doc.text("Signature:", margin, yPos);
        yPos += 5;
        doc.addImage(
          formData.artistSignature,
          "PNG",
          margin,
          yPos,
          imgWidth,
          imgHeight
        );
        yPos += imgHeight + 3;
      } catch {
        // If image fails to load, just add text
        addField("Signature", "(Signature provided)");
      }
    } else {
      addField("Signature", "");
    }

    addField(
      "Initials to confirm signature",
      sanitizeText(formData.artistInitials)
    );

    // Save the PDF
    const fileName = `Simplified-Agreement-${
      sanitizeText(formData.artist) || "Form"
    }.pdf`;
    doc.save(fileName);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="execution-agreement-page">
      <div className="agreement-container no-print">
        <div className="agreement-header">
          <button
            type="button"
            className="back-button"
            onClick={() => navigate(-1)}
          >
            ← Back
          </button>
          <h1>Simplified Beat Lease Agreement</h1>
          <p className="agreement-subtitle">
            Fill out the form below and download as PDF
          </p>
        </div>
        <div className="agreement-actions">
          <Button variant="primary" onClick={generatePDF}>
            📥 Download as PDF
          </Button>
          <Button variant="outline" onClick={handlePrint}>
            🖨️ Print
          </Button>
        </div>
      </div>

      <div className="agreement-form">
        <div className="form-header">
          <h1>BEAT LEASE AGREEMENT</h1>
        </div>

        <div className="form-section">
          <p className="section-intro">
            This Beat Lease Agreement ("Agreement") is made on{" "}
            <input
              type="date"
              name="agreementDate"
              value={formData.agreementDate}
              onChange={handleChange}
              className="text-input inline"
              style={{ minWidth: "150px" }}
            />{" "}
            by and between:
          </p>

          <div className="form-field">
            <label htmlFor="producer">
              <strong>Producer:</strong>
            </label>
            <input
              id="producer"
              type="text"
              name="producer"
              value={formData.producer}
              onChange={handleChange}
              className="text-input"
              placeholder="Producer name"
            />
          </div>

          <div className="form-field">
            <label htmlFor="artist">
              <strong>Artist:</strong>
            </label>
            <input
              id="artist"
              type="text"
              name="artist"
              value={formData.artist}
              onChange={handleChange}
              className="text-input"
              placeholder="Artist name"
            />
          </div>

          <p>Collectively referred to as "the Parties."</p>
        </div>

        <div className="form-separator" />

        <div className="form-section">
          <h2>1.) Purpose</h2>
          <p>
            The Artist wishes to acquire rights to use one or more
            instrumentals/beats produced by the Producer for commercial release.
            The Producer agrees to grant such rights under the terms outlined
            herein.
          </p>
        </div>

        <div className="form-section">
          <h2>2.) Song Titles</h2>
          <p>The following songs are covered under this Agreement:</p>

          {formData.songTitles.map((song, index) => (
            <div
              key={song.id}
              className="form-field"
              style={{ display: "flex", flexDirection: "row", gap: "0.5rem" }}
            >
              <span style={{ marginTop: "0.5rem" }}>{index + 1}.</span>
              <input
                type="text"
                id={`song-title-${song.id}`}
                value={song.title}
                onChange={(e) => handleSongTitleChange(song.id, e.target.value)}
                className="text-input"
                placeholder={`Song title ${index + 1}`}
                style={{ flex: 1 }}
                aria-label={`Song title ${index + 1}`}
              />
              {formData.songTitles.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSongTitle(song.id)}
                  aria-label={`Remove song title ${index + 1}`}
                  style={{
                    padding: "0.5rem 1rem",
                    background: "#ef4444",
                    color: "white",
                    border: "none",
                    borderRadius: "0.25rem",
                    cursor: "pointer",
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          ))}

          <div className="form-field">
            <button
              type="button"
              onClick={addSongTitle}
              style={{
                padding: "0.5rem 1rem",
                background: "#10b981",
                color: "white",
                border: "none",
                borderRadius: "0.25rem",
                cursor: "pointer",
                marginTop: "0.5rem",
              }}
            >
              + Add Song Title
            </button>
          </div>

          {formData.songTitles.length >= 6 && (
            <p style={{ marginTop: "1rem", fontStyle: "italic" }}>
              (Attach additional sheet if needed.)
            </p>
          )}
        </div>

        <div className="form-separator" />

        <div className="form-section">
          <h2>3.) Ownership and Rights (Exclusive Lease)</h2>
          <ol style={{ paddingLeft: "1.5rem" }}>
            <li>
              The Producer is and shall remain the sole creator and owner of the
              master instrumentals and underlying compositions of the Beats.
            </li>
            <li>
              Upon execution of this Agreement and receipt of full payment, the
              Artist is granted exclusive rights to use the Beat(s) to record,
              distribute, and commercially release new songs ("Songs").
            </li>
            <li>
              Under this exclusive lease, the Producer agrees not to license,
              sell, or distribute the same Beat(s) to any other artist, company,
              or third party.
            </li>
            <li>
              Both Parties shall be recognized as joint authors of each Song,
              with ownership split 50% Producer / 50% Artist on all revenues and
              royalties derived from the Songs.
            </li>
            <li>
              The Producer retains full copyright ownership of the original
              Beat(s) and may use them for portfolio, educational, and
              promotional purposes, provided such use does not commercially
              compete with the Artist's exclusive use.
            </li>
            <li>
              If the Artist fails to commercially release the Song within twelve
              (12) months of this Agreement, the exclusive rights shall
              automatically revert to the Producer.
            </li>
            <li>
              The Artist may commercially exploit the Song(s) without further
              approval from the Producer, provided all payments have been made
              in full and proper producer credit is given.
            </li>
          </ol>
        </div>

        <div className="form-section">
          <h2>4.) Revenue and Royalties</h2>
          <ol style={{ paddingLeft: "1.5rem" }}>
            <li>
              Streaming Revenue: All royalties and revenue generated from
              streaming platforms (Spotify, Apple Music, YouTube, etc.) shall be
              split 50% Producer / 50% Artist.
            </li>
            <li>
              Publishing Royalties: The Song's publishing shall be split equally
              between the Parties (50% to Artist, 50% to Producer).
            </li>
            <li>
              Performance Royalties: Both Parties must register their respective
              shares with their Performance Rights Organizations (PROs), such as
              ASCAP or BMI.
            </li>
            <li>
              Mechanical Royalties: Any mechanical income (digital downloads,
              physical copies, etc.) shall be shared equally between both
              Parties.
            </li>
          </ol>
        </div>

        <div className="form-section">
          <h2>5.) Payment Plan</h2>
          <div className="form-field inline-field">
            <label
              htmlFor="paymentPlanTotalAmount"
              style={{ color: "#000", fontWeight: "bold" }}
            >
              Total Amount:
            </label>
            <span style={{ color: "#000" }}>$</span>
            <input
              id="paymentPlanTotalAmount"
              type="number"
              name="paymentPlanTotalAmount"
              value={formData.paymentPlanTotalAmount}
              onChange={handleChange}
              className="text-input short"
              placeholder="e.g., 600"
              step="0.01"
              min="0"
              style={{ color: "#000" }}
            />
            <span style={{ color: "#000" }}>USD</span>
          </div>
          <div className="form-field inline-field">
            <label
              htmlFor="paymentPlanPerPayment"
              style={{ color: "#000", fontWeight: "bold" }}
            >
              Payment per Period:
            </label>
            <span style={{ color: "#000" }}>$</span>
            <input
              id="paymentPlanPerPayment"
              type="number"
              name="paymentPlanPerPayment"
              value={formData.paymentPlanPerPayment}
              onChange={handleChange}
              className="text-input short"
              placeholder="e.g., 75"
              step="0.01"
              min="0"
              style={{ color: "#000" }}
            />
            <span style={{ color: "#000" }}>USD</span>
          </div>
          <div className="form-field">
            <label
              htmlFor="paymentPlanFrequency"
              style={{ color: "#000", fontWeight: "bold" }}
            >
              Payment Frequency:
            </label>
            <select
              id="paymentPlanFrequency"
              name="paymentPlanFrequency"
              value={formData.paymentPlanFrequency}
              onChange={handleChange}
              className="text-input"
              style={{ color: "#000" }}
            >
              <option value="Weekly">Weekly</option>
              <option value="Bi-Weekly">Bi-Weekly</option>
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
              <option value="Semi-Annually">Semi-Annually</option>
              <option value="Annually">Annually</option>
            </select>
          </div>
          <div className="form-field">
            <label
              htmlFor="paymentPlanStartDate"
              style={{ color: "#000", fontWeight: "bold" }}
            >
              Start Date:
            </label>
            <input
              id="paymentPlanStartDate"
              type="date"
              name="paymentPlanStartDate"
              value={formData.paymentPlanStartDate}
              onChange={handleChange}
              className="text-input"
              style={{ color: "#000" }}
            />
          </div>

          {paymentSchedule.length > 0 && (
            <div className="form-field" style={{ marginTop: "1.5rem" }}>
              <h3
                style={{
                  marginBottom: "1rem",
                  fontSize: "1.1rem",
                  fontWeight: "bold",
                  color: "#000",
                }}
              >
                Payment Schedule
              </h3>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  border: "1px solid #ddd",
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: "#f5f5f5" }}>
                    <th
                      style={{
                        padding: "0.75rem",
                        textAlign: "left",
                        borderBottom: "2px solid #ddd",
                        fontWeight: "bold",
                        color: "#000",
                      }}
                    >
                      Payment #
                    </th>
                    <th
                      style={{
                        padding: "0.75rem",
                        textAlign: "left",
                        borderBottom: "2px solid #ddd",
                        fontWeight: "bold",
                        color: "#000",
                      }}
                    >
                      Amount Due
                    </th>
                    <th
                      style={{
                        padding: "0.75rem",
                        textAlign: "left",
                        borderBottom: "2px solid #ddd",
                        fontWeight: "bold",
                        color: "#000",
                      }}
                    >
                      Due Date
                    </th>
                    <th
                      style={{
                        padding: "0.75rem",
                        textAlign: "left",
                        borderBottom: "2px solid #ddd",
                        fontWeight: "bold",
                        color: "#000",
                      }}
                    >
                      Paid (Initials)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paymentSchedule.map((payment) => (
                    <tr
                      key={`payment-${payment.paymentNumber}-${payment.dueDate}`}
                      style={{
                        backgroundColor:
                          payment.paymentNumber % 2 === 0 ? "#fff" : "#f9f9f9",
                      }}
                    >
                      <td
                        style={{
                          padding: "0.75rem",
                          borderBottom: "1px solid #ddd",
                          color: "#000",
                        }}
                      >
                        {payment.paymentNumber}
                      </td>
                      <td
                        style={{
                          padding: "0.75rem",
                          borderBottom: "1px solid #ddd",
                          color: "#000",
                        }}
                      >
                        ${payment.amount.toFixed(2)}
                      </td>
                      <td
                        style={{
                          padding: "0.75rem",
                          borderBottom: "1px solid #ddd",
                          color: "#000",
                        }}
                      >
                        {payment.dueDate}
                      </td>
                      <td
                        style={{
                          padding: "0.75rem",
                          borderBottom: "1px solid #ddd",
                          color: "#000",
                        }}
                      >
                        {/* Empty for initials */}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p style={{ marginTop: "1rem", fontSize: "10pt" }}>
                All payments must be made no later than 11:59:59 PM on each
                listed due date. Failure to complete payment by the stated time
                may result in suspension of usage rights until the balance is
                paid in full.
              </p>
            </div>
          )}
        </div>

        <div className="form-section">
          <h2>6. Producer Credit</h2>
          <div className="form-field">
            <label htmlFor="producerCredit">
              <strong>Producer Credit Text:</strong>
            </label>
            <input
              id="producerCredit"
              type="text"
              name="producerCredit"
              value={formData.producerCredit}
              onChange={handleChange}
              className="text-input"
              placeholder="Produced by Worldlinkstudio"
            />
          </div>
          <p>
            The Producer shall receive full credit on all releases and
            promotional materials as: "{formData.producerCredit}"
          </p>
        </div>

        <div className="form-section">
          <h2>7. Delivery</h2>
          <p>
            Upon execution of this Agreement and receipt of the initial payment,
            the Producer will deliver the Beat(s) in WAV and/or MP3 format to
            the Artist.
          </p>
        </div>

        <div className="form-section">
          <h2>8. Warranties</h2>
          <p>
            The Producer warrants that each Beat is original and free of
            third-party claims. The Artist warrants that their lyrics, vocals,
            and additional material added are original and free of infringement.
          </p>
        </div>

        <div className="form-section">
          <h2>9. Term and Termination</h2>
          <p>
            This Agreement remains in effect for the life of each Song unless
            terminated in writing by both Parties. If either Party breaches this
            Agreement, the other may terminate and pursue appropriate remedies.
          </p>
        </div>

        <div className="form-section">
          <h2>10. Governing Law</h2>
          <div className="form-field">
            <label htmlFor="governingLaw">
              <strong>State:</strong>
            </label>
            <input
              id="governingLaw"
              type="text"
              name="governingLaw"
              value={formData.governingLaw}
              onChange={handleChange}
              className="text-input"
              placeholder="e.g., New York"
            />
          </div>
          <p>
            This Agreement shall be governed by and construed according to the
            laws of the State of {formData.governingLaw || "___________"}.
          </p>
        </div>

        <div className="form-section">
          <h2>11. Entire Agreement</h2>
          <p>
            This document contains the full understanding between both Parties.
            Any changes must be made in writing and signed by both.
          </p>
        </div>

        <div className="form-separator" />

        <div className="form-section">
          <p style={{ fontWeight: "bold", marginBottom: "1rem" }}>
            * You (ARTIST) are in agreement to enter this legally binding
            contract by filling the form out below
          </p>

          <div className="form-field">
            <label className="checkbox-label" style={{ cursor: "pointer" }}>
              <input
                type="checkbox"
                name="agreementAccepted"
                checked={formData.agreementAccepted}
                onChange={handleChange}
                style={{ display: "none" }}
              />
              <span
                className="checkbox-box"
                style={{
                  display: "inline-block",
                  width: "1em",
                  height: "1em",
                  border: "2px solid #000",
                  marginRight: "0.5rem",
                  verticalAlign: "middle",
                  backgroundColor: formData.agreementAccepted
                    ? "#000"
                    : "transparent",
                }}
              >
                {formData.agreementAccepted && (
                  <span
                    style={{
                      color: "white",
                      fontSize: "0.8em",
                      lineHeight: "1em",
                      display: "block",
                      textAlign: "center",
                    }}
                  >
                    ✓
                  </span>
                )}
              </span>
              <strong>
                You hereby agree to the terms and conditions of this agreement.
              </strong>
            </label>
          </div>

          <div className="form-field">
            <label htmlFor="artistFullName">
              <strong>Full Name:</strong>
            </label>
            <input
              id="artistFullName"
              type="text"
              name="artistFullName"
              value={formData.artistFullName}
              onChange={handleChange}
              className="text-input"
              placeholder="Enter full name"
            />
          </div>

          <div className="form-field">
            <label htmlFor="artistEmail">
              <strong>Email:</strong>
            </label>
            <input
              id="artistEmail"
              type="email"
              name="artistEmail"
              value={formData.artistEmail}
              onChange={handleChange}
              className="text-input"
              placeholder="Enter email address"
            />
          </div>

          <div className="form-field">
            <div>
              <strong>Signature:</strong>
            </div>
            <SignaturePad
              value={formData.artistSignature}
              onChange={(signature) => {
                setFormData((prev) => ({
                  ...prev,
                  artistSignature: signature,
                }));
              }}
            />
          </div>

          <div className="form-field">
            <label htmlFor="artistInitials">
              <strong>Initials to confirm signature:</strong>
            </label>
            <input
              id="artistInitials"
              type="text"
              name="artistInitials"
              value={formData.artistInitials}
              onChange={handleChange}
              className="text-input short"
              placeholder="Initials"
            />
          </div>
        </div>
      </div>

      <div
        className="agreement-container no-print"
        style={{ marginTop: "2rem" }}
      >
        <div className="agreement-actions">
          <Button variant="primary" onClick={generatePDF}>
            📥 Download as PDF
          </Button>
          <Button variant="outline" onClick={handlePrint}>
            🖨️ Print
          </Button>
          <Button variant="outline" onClick={() => navigate(-1)}>
            Back
          </Button>
        </div>
      </div>
    </div>
  );
};
