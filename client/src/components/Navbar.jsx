import { NavLink } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="navbar">
      <span className="brand">Whisk and Quote · Price Calculator</span>
      <NavLink to="/" end>Dashboard</NavLink>
      <NavLink to="/ingredients">Ingredients</NavLink>
      <NavLink to="/recipes">Recipes</NavLink>
    </nav>
  );
}
