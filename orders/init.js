// Only the Telegram launch fragment carries the compressed private selection.
const launch=new URLSearchParams(location.hash.slice(1));
const pack=launch.get('jobs');
launch.delete('jobs');
history.replaceState(null,'',location.pathname+(launch.has('tgWebAppData')?'#'+launch.toString():''));
