/* eslint-disable react/destructuring-assignment */
import { useState } from 'react';

const TreeSearch = (props) => {
    const [state, setState] = useState({
        searchString: props.searchString,
        searchFocusIndex: props.searchFocusIndex,
        searchFoundCount: props.searchFocusIndex
    });

    const handleChange = (event) => {
        const newVal = { ...state, searchString: event.target.value };
        setState(newVal);
        props.onChange(state);
    };

    const selectPrevMatch = () => {
        const { searchFocusIndex, searchFoundCount } = state;
        setState({
            ...state,
            searchFocusIndex:
                searchFocusIndex !== null ? (searchFoundCount + searchFocusIndex - 1) % searchFoundCount : searchFoundCount - 1
        });
        props.onChange(state);
    };

    const selectNextMatch = () => {
        const { searchFocusIndex, searchFoundCount } = state;
        setState({
            ...state,
            searchFocusIndex: searchFocusIndex !== null ? (searchFocusIndex + 1) % searchFoundCount : 0
        });
        props.onChange(state);
    };

    return (
        <div style={{ flex: '0 0 auto', padding: '0 15px' }}>
            <form
                style={{ display: 'inline-block' }}
                onSubmit={(event) => {
                    event.preventDefault();
                }}
            >
                <label htmlFor="find-box">
                    {/* Search:&nbsp; */}
                    <input id="find-box" type="text" value={state.searchString} onChange={handleChange} />
                </label>
                <button type="button" disabled={!state.searchFoundCount} onClick={selectPrevMatch}>
                    &lt;
                </button>

                <button type="submit" disabled={!state.searchFoundCount} onClick={selectNextMatch}>
                    &gt;
                </button>

                <span>
                    &nbsp;
                    {state.searchFoundCount > 0 ? state.searchFocusIndex + 1 : 0}
                    &nbsp;/&nbsp;
                    {state.searchFoundCount || 0}
                </span>
            </form>
        </div>
    );
};

export default TreeSearch;
