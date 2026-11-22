import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { MailService } from '../mail/mail.service';

export interface ScheduleMeetingInput {
  requestId: string;
  topic?: string;
  spot?: string;
  startTime: string;
  durationMinutes?: number;
  isVirtual?: boolean;
  customMeetingLink?: string;
  sendEmail?: boolean;
}

@Injectable()
export class MeetingsService {
  private readonly logger = new Logger(MeetingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService
  ) {}

  private mapMeetingDto(m: any) {
    return {
      _id: m.id,
      id: m.id,
      requestId: m.requestId,
      organizer: {
        _id: m.organizer.id,
        id: m.organizer.id,
        name: m.organizer.displayName,
        email: m.organizer.emailNormalized,
        profileImage: m.organizer.profileImage,
      },
      attendee: {
        _id: m.attendee.id,
        id: m.attendee.id,
        name: m.attendee.displayName,
        email: m.attendee.emailNormalized,
        profileImage: m.attendee.profileImage,
      },
      topic: m.topic,
      spot: m.spot,
      isVirtual: m.isVirtual,
      meetingLink: m.meetingLink,
      googleCalendarUrl: m.googleCalendarUrl,
      startTime: m.startTime,
      durationMinutes: m.durationMinutes,
      status: m.status,
      emailSent: m.emailSent,
      emailPreviewUrl: m.emailPreviewUrl,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    };
  }

  async scheduleMeeting(userId: string, input: ScheduleMeetingInput) {
    if (!input.requestId) {
      throw new BadRequestException('Exchange request ID is required');
    }
    if (!input.startTime) {
      throw new BadRequestException('Meeting start time is required');
    }

    const exchangeRequest = await this.prisma.exchangeRequest.findUnique({
      where: { id: input.requestId },
      include: {
        sender: true,
        recipient: true,
      },
    });

    if (!exchangeRequest) {
      throw new NotFoundException('Exchange request not found');
    }

    if (exchangeRequest.senderId !== userId && exchangeRequest.recipientId !== userId) {
      throw new ForbiddenException('You are not a participant in this exchange request');
    }

    const isSender = userId === exchangeRequest.senderId;
    const organizer = isSender ? exchangeRequest.sender : exchangeRequest.recipient;
    const attendee = isSender ? exchangeRequest.recipient : exchangeRequest.sender;

    const topic = (input.topic || 'Skill Exchange Session').trim();
    const spot = (input.spot || 'Campus Library').trim();
    const spotLower = spot.toLowerCase();
    const isVirtualFinal =
      input.isVirtual ||
      spotLower.includes('virtual') ||
      spotLower.includes('call') ||
      spotLower.includes('meet');

    let meetingLinkFinal = (input.customMeetingLink || '').trim();
    if (!meetingLinkFinal && isVirtualFinal) {
      const p1 = Math.random().toString(36).substring(2, 5);
      const p2 = Math.random().toString(36).substring(2, 6);
      const p3 = Math.random().toString(36).substring(2, 5);
      meetingLinkFinal = `https://meet.google.com/${p1}-${p2}-${p3}`;
    }

    const durationMinutes = Number(input.durationMinutes) || 45;
    const startTimeObj = new Date(input.startTime);
    const endTimeObj = new Date(startTimeObj.getTime() + durationMinutes * 60 * 1000);

    // Generate Google Calendar direct URL
    const clientOrigin = process.env.WEB_BASE_URL || 'http://localhost:5173';
    const startIso = startTimeObj.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const endIso = endTimeObj.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    const gCalDescription = `Skill exchange session on SkillSwap Campus.\nTopic: ${topic}\nOrganizer: ${organizer.displayName} (${organizer.emailNormalized})\nAttendee: ${attendee.displayName} (${attendee.emailNormalized})\nLocation: ${spot}${meetingLinkFinal ? `\nMeeting Link: ${meetingLinkFinal}` : ''}\nSkillSwap: ${clientOrigin}/requests`;

    const gCalParams = new URLSearchParams({
      action: 'TEMPLATE',
      text: `SkillSwap: ${topic} w/ ${attendee.displayName}`,
      dates: `${startIso}/${endIso}`,
      details: gCalDescription,
      location: meetingLinkFinal || spot,
    });
    if (attendee.emailNormalized) {
      gCalParams.set('add', attendee.emailNormalized);
    }
    const googleCalendarUrl = `https://calendar.google.com/calendar/render?${gCalParams.toString()}`;

    let emailSent = false;
    let emailPreviewUrl: string | null = null;

    if (input.sendEmail !== false && attendee.emailNormalized) {
      try {
        const mailRes = await this.mailService.sendMeetingInvitation({
          to: attendee.emailNormalized,
          recipientName: attendee.displayName,
          senderName: organizer.displayName,
          senderEmail: organizer.emailNormalized,
          topic,
          startTime: startTimeObj,
          durationMinutes,
          spot,
          meetingLink: meetingLinkFinal,
          clientOrigin,
        });

        emailSent = true;
        emailPreviewUrl = mailRes.previewUrl;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.error(`Failed to send email invite: ${msg}`);
      }
    }

    const meeting = await this.prisma.meeting.create({
      data: {
        requestId: exchangeRequest.id,
        organizerId: organizer.id,
        attendeeId: attendee.id,
        topic,
        spot,
        isVirtual: isVirtualFinal,
        meetingLink: meetingLinkFinal || null,
        googleCalendarUrl,
        startTime: startTimeObj,
        durationMinutes,
        status: 'scheduled',
        emailSent,
        emailPreviewUrl,
      },
      include: {
        organizer: true,
        attendee: true,
      },
    });

    return {
      success: true,
      meeting: this.mapMeetingDto(meeting),
    };
  }

  async getMeetingsForRequest(requestId: string, userId: string) {
    const exchangeRequest = await this.prisma.exchangeRequest.findUnique({
      where: { id: requestId },
    });

    if (!exchangeRequest) {
      throw new NotFoundException('Exchange request not found');
    }

    if (exchangeRequest.senderId !== userId && exchangeRequest.recipientId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    const meetings = await this.prisma.meeting.findMany({
      where: { requestId },
      include: {
        organizer: true,
        attendee: true,
      },
      orderBy: { startTime: 'asc' },
    });

    return {
      success: true,
      meetings: meetings.map((m) => this.mapMeetingDto(m)),
    };
  }

  async cancelMeeting(id: string, userId: string) {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id },
      include: {
        organizer: true,
        attendee: true,
      },
    });

    if (!meeting) {
      throw new NotFoundException('Meeting not found');
    }

    if (meeting.organizerId !== userId && meeting.attendeeId !== userId) {
      throw new ForbiddenException('Only session participants can cancel this meeting');
    }

    const updated = await this.prisma.meeting.update({
      where: { id },
      data: { status: 'cancelled' },
      include: {
        organizer: true,
        attendee: true,
      },
    });

    return {
      success: true,
      meeting: this.mapMeetingDto(updated),
    };
  }
}
