import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class RequestsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapRequestDto(req: any) {
    return {
      _id: req.id,
      id: req.id,
      sender: {
        _id: req.sender.id,
        id: req.sender.id,
        name: req.sender.displayName,
        email: req.sender.emailNormalized,
        course: req.sender.course,
        teachSkills: req.sender.teachSkills,
        learnSkills: req.sender.learnSkills,
        profileImage: req.sender.profileImage,
      },
      recipient: {
        _id: req.recipient.id,
        id: req.recipient.id,
        name: req.recipient.displayName,
        email: req.recipient.emailNormalized,
        course: req.recipient.course,
        teachSkills: req.recipient.teachSkills,
        learnSkills: req.recipient.learnSkills,
        profileImage: req.recipient.profileImage,
      },
      message: req.message,
      status: req.status,
      sharedNotes: req.sharedNotes,
      savedRoadmap: req.savedRoadmap,
      createdAt: req.createdAt,
      updatedAt: req.updatedAt,
    };
  }

  async getRequests(userId: string) {
    const requests = await this.prisma.exchangeRequest.findMany({
      where: {
        OR: [{ senderId: userId }, { recipientId: userId }],
      },
      include: {
        sender: true,
        recipient: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      count: requests.length,
      requests: requests.map((r) => this.mapRequestDto(r)),
    };
  }

  async getRequestById(id: string, userId: string) {
    const request = await this.prisma.exchangeRequest.findUnique({
      where: { id },
      include: {
        sender: true,
        recipient: true,
      },
    });

    if (!request || (request.senderId !== userId && request.recipientId !== userId)) {
      throw new NotFoundException('Exchange request not found');
    }

    return {
      success: true,
      request: this.mapRequestDto(request),
    };
  }

  async createRequest(senderId: string, recipientId: string, message: string = '') {
    if (!recipientId) {
      throw new BadRequestException('A valid recipient is required');
    }

    if (senderId === recipientId) {
      throw new BadRequestException('You cannot send a request to yourself');
    }

    const recipient = await this.prisma.user.findUnique({
      where: { id: recipientId },
    });

    if (!recipient) {
      throw new NotFoundException('Recipient not found');
    }

    // Check for duplicate pending requests in either direction
    const existing = await this.prisma.exchangeRequest.findFirst({
      where: {
        status: 'pending',
        OR: [
          { senderId, recipientId },
          { senderId: recipientId, recipientId: senderId },
        ],
      },
    });

    if (existing) {
      const sentByMe = existing.senderId === senderId;
      throw new ConflictException(
        sentByMe
          ? 'You already have a pending request with this student'
          : 'This student has already sent you a request — check My Requests'
      );
    }

    const request = await this.prisma.exchangeRequest.create({
      data: {
        senderId,
        recipientId,
        message: message.trim(),
        status: 'pending',
      },
      include: {
        sender: true,
        recipient: true,
      },
    });

    return {
      success: true,
      request: this.mapRequestDto(request),
    };
  }

  async updateRequestStatus(id: string, userId: string, status: string) {
    if (!['accepted', 'declined'].includes(status)) {
      throw new BadRequestException('Status must be accepted or declined');
    }

    const request = await this.prisma.exchangeRequest.findUnique({
      where: { id },
      include: {
        sender: true,
        recipient: true,
      },
    });

    if (!request || (request.senderId !== userId && request.recipientId !== userId)) {
      throw new NotFoundException('Exchange request not found');
    }

    if (request.recipientId !== userId) {
      throw new ForbiddenException('Only the recipient can accept or decline this request');
    }

    if (request.status !== 'pending') {
      throw new ConflictException(`This request has already been ${request.status}`);
    }

    const updated = await this.prisma.exchangeRequest.update({
      where: { id },
      data: { status },
      include: {
        sender: true,
        recipient: true,
      },
    });

    return {
      success: true,
      request: this.mapRequestDto(updated),
    };
  }
}
