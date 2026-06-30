import './CustomLoader.scss';

export default function CustomLoader({ message = '' }) {
    return (
        <div className="loading">
            <div className="logo-animation">
                <img className="roundLogo" src="https://static.toiimg.com/photo/97551355.cms" alt="logo" />
                <p>
                    <span className="dotWrapper">
                        <span className="stage">
                            <span className="dotCollision" />
                        </span>
                        {message}
                    </span>
                </p>
            </div>
        </div>
    );
}
