import { Link } from "react-router-dom";
import { Intro } from "./Workbench";
export default function Guides() {
  return (
    <div className="wrap shellPage">
      <Intro
        tag="LIBRARY / FIELD GUIDES"
        title="Field"
        accent="guides."
        copy="Practical starting points for the work around your learning roadmap."
      />
      <div className="panelGrid guideList">
        <section className="panel">
          <h2>System design primer</h2>
          <ol>
            <li>
              Define the user action, latency target, and data retention window.
            </li>
            <li>
              Estimate requests per second and storage growth. State the
              assumptions behind each estimate.
            </li>
            <li>
              Sketch a write path and a read path. Identify which operations
              require consistency.
            </li>
            <li>
              Model a dependency failure, describe recovery, and choose a metric
              that detects the problem.
            </li>
          </ol>
          <Link to="/interview-prep">Rehearse your design</Link>
        </section>
        <section className="panel">
          <h2>Certification guide</h2>
          <p>
            Choose an exam aligned with your target role. Read its objectives,
            complete a hands-on project, and compare your results against the
            exam guide before booking.
          </p>
          <ul>
            <li>
              <a href="https://aws.amazon.com/certification/">
                AWS Certification
              </a>{" "}
              · architecture, operations, and cloud foundations
            </li>
            <li>
              <a href="https://cloud.google.com/learn/certification">
                Google Cloud certifications
              </a>{" "}
              · associate cloud and professional engineering tracks
            </li>
            <li>
              <a href="https://learn.microsoft.com/en-us/credentials/">
                Microsoft credentials
              </a>{" "}
              · Azure role-based exams and applied skills
            </li>
            <li>
              The TensorFlow Developer exam has closed. Use the learning
              materials for practice.{" "}
              <a href="https://www.tensorflow.org/certificate">
                Program status
              </a>
            </li>
          </ul>
        </section>
        <section className="panel">
          <h2>AI-era skills</h2>
          <p>
            Start with a small evaluation set for a task in your target role.
            Compare simple prompting against retrieval, log model errors, and
            test the effect of missing or irrelevant context.
          </p>
          <p>
            For a web role, verify generated components with accessibility and
            behavior tests. For a data role, inspect provenance and compare
            outputs against held-out examples.
          </p>
          <Link to="/careers?domain=AI%2FML">Explore applied AI paths</Link>
        </section>
        <section className="panel">
          <h2>Open-source contributions</h2>
          <ol>
            <li>
              Choose a project you already use. Read its contributing guide and
              run the existing tests.
            </li>
            <li>
              Reproduce a documentation mismatch or write a regression test for
              a reported bug.
            </li>
            <li>
              Discuss the intended change on the issue, keep the patch small,
              and include verification steps.
            </li>
          </ol>
          <a href="https://opensource.guide/how-to-contribute/">
            Open Source Guides
          </a>
        </section>
        <section className="panel">
          <h2>Hackathons & competitions</h2>
          <p>
            Choose one measurable problem and freeze a small demo scope early.
            For a data competition, define a leakage-safe validation split
            before tuning the model. Keep a results log and publish what you
            learned.
          </p>
          <a href="https://www.kaggle.com/competitions">
            Browse Kaggle competitions
          </a>
        </section>
        <section className="panel">
          <h2>Professional community</h2>
          <p>
            Bring one concrete artifact to a meetup or study group. Ask a
            focused question about a design choice, credit the feedback, and
            share the revised result. Keep a short list of people whose work you
            can help in return.
          </p>
          <h3>Sustainable pacing</h3>
          <p>
            Reserve one session each week for review. If you miss a week, update
            your time budget and restart at your next prerequisite. Protect
            recovery time between focused sessions.
          </p>
          <Link to="/onboarding">Adjust study preferences</Link>
        </section>
      </div>
    </div>
  );
}
