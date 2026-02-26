import 'dayjs/locale/vi';

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.locale('vi');
dayjs.extend(utc);

export default dayjs;
