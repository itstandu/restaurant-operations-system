import { Global, Module } from '@nestjs/common';

import { WebSocketModule } from '../websocket';

import { EventsService } from './events.service';

@Global()
@Module({
  imports: [WebSocketModule],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
