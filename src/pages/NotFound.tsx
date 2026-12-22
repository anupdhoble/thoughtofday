import { Link } from 'react-router';
import { Empty } from '../components/Page.tsx';

export const NotFound = () => (
  <div className="pt-10"><Empty title="This page does not exist" action={<Link to="/" className="btn btn-solid">Go to today’s thought</Link>}>The address may be mistyped or out of date.</Empty></div>
);
