import { Icon } from '../../components/ui.jsx';

export function AuthStory({ register = false }) {
  return <section className="auth-story">
    <span className="story-kicker"><span />A little clarity. A lot of possibility.</span>
    <h1>{register ? <>Good things start with <em>a first step.</em></> : <>Your next chapter,<br /><em>beautifully organized.</em></>}</h1>
    <p>From the first application to the final handshake. Make space for the work you want, and keep every next step in view.</p>
    <div className="story-workspace" aria-label="Illustration of the ApplyMar workflow">
      <div className="story-workspace-head"><span className="window-dots"><i /><i /><i /></span><span>Your next chapter</span><Icon name="spark" size={15} /></div>
      <div className="story-workspace-body"><span className="eyebrow">A little more momentum</span><div className="story-momentum"><strong>Every step counts.</strong><span><Icon name="chart" size={16} />Keep growing</span></div><div className="story-stages"><span className="complete" /><span className="complete" /><span className="current" /><span /><span /></div><div className="story-stage-labels"><span>Discover</span><span>Apply</span><span>Connect</span><span>Grow</span></div>
        <div className="story-task"><span className="story-task-icon"><Icon name="calendar" size={18} /></span><div><strong>Show up prepared</strong><small>Your interviews, notes, and checklists. Together.</small></div><Icon name="check" size={17} /></div>
        <div className="story-task"><span className="story-task-icon lilac"><Icon name="users" size={18} /></span><div><strong>Find your people</strong><small>Connect opportunities with the right next step.</small></div><Icon name="arrow" size={17} /></div>
      </div>
      <div className="story-floating-note"><span><Icon name="check" size={16} /></span><div><strong>You're moving forward</strong><small>One thoughtful step at a time</small></div></div>
    </div>
    <div className="story-assurances"><span><Icon name="shield" size={15} />Your own workspace</span><span><Icon name="briefcase" size={15} />Every role, connected</span></div>
  </section>;
}
